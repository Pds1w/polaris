/* ==========================================================================
   POLARIS — quest.js
   Миссия «Полярный сигнал»: кибер-зима, криокристаллы и цифровое сияние.
   ========================================================================== */

(function () {
  "use strict";

  var MODULES = {
    sky: {
      label: "Карта неба",
      icon: "icon-telescope",
      hint: "Выберите 2 разных объекта на карте"
    },
    solar: {
      label: "Солнечная система",
      icon: "icon-planet",
      hint: "Откройте карточки 2 разных планет"
    },
    observatory: {
      label: "Наблюдения",
      icon: "icon-moon",
      hint: "Измените дату Луны и выберите город"
    },
    gallery: {
      label: "Галерея",
      icon: "icon-gallery",
      hint: "Откройте 2 разных снимка NASA"
    }
  };

  var ORDER = ["sky", "solar", "observatory", "gallery"];
  var DURATION = 300000;
  var MODULE_BONUS = 15000;
  var BEST_KEY = "polaris:quest-best";

  var state = {
    status: "idle",
    remainingMs: DURATION,
    bonusMs: 0,
    manualPaused: false,
    startedAt: 0,
    lastTick: Date.now(),
    lastPaused: null,
    score: 0,
    best: readBest(),
    crystals: {
      sky: [],
      solar: [],
      observatory: [],
      gallery: []
    }
  };

  var refs = {};
  var timerId = null;
  var pulseTimer = null;
  var victoryTimer = null;
  var audioCtx = null;

  function byId(id) {
    return document.getElementById(id);
  }

  function totalCrystals() {
    return ORDER.reduce(function (sum, key) {
      return sum + state.crystals[key].length;
    }, 0);
  }

  function completedModules() {
    return ORDER.filter(function (key) {
      return state.crystals[key].length >= 2;
    }).length;
  }

  function formatTime(ms) {
    var totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = totalSeconds % 60;
    return minutes + ":" + (seconds < 10 ? "0" : "") + seconds;
  }

  function readBest() {
    try {
      var raw = localStorage.getItem(BEST_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return data && typeof data.score === "number" ? data : null;
    } catch (error) {
      return null;
    }
  }

  function writeBest(entry) {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(entry));
    } catch (error) {
      /* В приватном режиме рекорд просто не сохранится. */
    }
  }

  function hasOpenOverlay() {
    return !!document.querySelector(".overlay.is-open");
  }

  function isPaused() {
    return (
      document.hidden ||
      state.manualPaused ||
      document.body.classList.contains("menu-open") ||
      hasOpenOverlay()
    );
  }

  function pulseHud() {
    if (!refs.hud || refs.hud.hidden) return;
    refs.hud.classList.remove("is-pulse");
    // Перезапуск CSS-анимации.
    void refs.hud.offsetWidth;
    refs.hud.classList.add("is-pulse");
    window.clearTimeout(pulseTimer);
    pulseTimer = window.setTimeout(function () {
      refs.hud.classList.remove("is-pulse");
    }, 600);
  }

  /* ---------- Звук ---------- */

  function getAudioContext() {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      if (!audioCtx) audioCtx = new Ctor();
      if (audioCtx.state === "suspended") {
        var resume = audioCtx.resume();
        if (resume && typeof resume.catch === "function") resume.catch(function () {});
      }
      return audioCtx;
    } catch (error) {
      return null;
    }
  }

  function tone(context, frequency, start, duration, type, volume) {
    var oscillator = context.createOscillator();
    var gain = context.createGain();
    var at = context.currentTime + start;

    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume || 0.035, at + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.03);
  }

  function playSound(kind) {
    var settings = window.Polaris && window.Polaris.getSettings
      ? window.Polaris.getSettings()
      : { sound: true };
    if (!settings.sound) return;

    var context = getAudioContext();
    if (!context) return;

    var patterns = {
      start: [
        [520, 0, 0.1, "triangle", 0.03],
        [780, 0.09, 0.14, "triangle", 0.025]
      ],
      crystal: [
        [880, 0, 0.08, "sine", 0.025],
        [1320, 0.055, 0.13, "sine", 0.02]
      ],
      module: [
        [660, 0, 0.1, "triangle", 0.025],
        [880, 0.09, 0.1, "triangle", 0.025],
        [1100, 0.18, 0.16, "triangle", 0.022]
      ],
      ready: [
        [523, 0, 0.1, "triangle", 0.03],
        [659, 0.1, 0.1, "triangle", 0.03],
        [784, 0.2, 0.1, "triangle", 0.03],
        [1047, 0.3, 0.24, "triangle", 0.028]
      ],
      win: [
        [523, 0, 0.12, "triangle", 0.03],
        [659, 0.12, 0.12, "triangle", 0.03],
        [784, 0.24, 0.12, "triangle", 0.03],
        [1047, 0.36, 0.3, "triangle", 0.03],
        [1319, 0.42, 0.32, "sine", 0.02]
      ],
      lose: [
        [330, 0, 0.18, "sawtooth", 0.02],
        [262, 0.16, 0.2, "sawtooth", 0.018],
        [196, 0.34, 0.3, "sawtooth", 0.016]
      ]
    };

    var notes = patterns[kind] || [];
    notes.forEach(function (note) {
      tone(context, note[0], note[1], note[2], note[3], note[4]);
    });
  }

  /* ---------- Отрисовка ---------- */

  function renderCrystals() {
    if (!refs.crystals) return;
    var total = totalCrystals();
    var nodes = refs.crystals.querySelectorAll(".quest-crystal");
    Array.prototype.forEach.call(nodes, function (node, index) {
      node.classList.toggle("is-filled", index < total);
    });
  }

  function renderTimer() {
    if (!refs.timer) return;
    var paused = state.status === "playing" && isPaused();
    refs.timer.classList.toggle("is-paused", paused);
    refs.timer.classList.toggle(
      "is-low",
      state.status === "playing" && !paused && state.remainingMs <= 30000
    );

    if (paused) {
      refs.timer.textContent = "Пауза";
      return;
    }

    refs.timer.textContent = formatTime(state.remainingMs);
  }

  function nextModuleKey() {
    for (var i = 0; i < ORDER.length; i += 1) {
      if (state.crystals[ORDER[i]].length < 2) return ORDER[i];
    }
    return null;
  }

  function renderHud() {
    if (!refs.hud) return;

    var active = state.status === "playing" || state.status === "ready";
    refs.hud.hidden = !active;
    document.body.classList.toggle("quest-active", active);

    if (!active) return;

    var total = totalCrystals();
    var paused = state.status === "playing" && isPaused();
    var moduleKey = nextModuleKey();

    refs.hud.classList.toggle("is-ready", state.status === "ready");
    refs.hud.classList.toggle("is-paused", paused);
    refs.hudCount.textContent = total + " / 8";
    refs.hudFill.style.width = (total / 8) * 100 + "%";

    if (state.status === "ready") {
      refs.hudTask.textContent = "Все 8 кристаллов собраны. Запустите полярное сияние.";
    } else if (state.manualPaused) {
      refs.hudTask.textContent = "Миссия на паузе. Нажмите «Продолжить», когда будете готовы.";
    } else if (hasOpenOverlay()) {
      refs.hudTask.textContent = "Таймер остановлен, пока открыто окно. Закройте его, чтобы продолжить.";
    } else {
      refs.hudTask.textContent =
        MODULES[moduleKey].label + " · " +
        state.crystals[moduleKey].length + "/2 — " + MODULES[moduleKey].hint;
    }

    refs.pauseBtn.textContent = state.manualPaused ? "Продолжить" : "Пауза";
    refs.pauseBtn.disabled = state.status !== "playing";
    refs.finishBtn.hidden = state.status !== "ready";

    renderCrystals();
    renderTimer();
  }

  function renderBanner() {
    if (!refs.banner) return;

    var total = totalCrystals();
    refs.bannerCount.textContent = total + " / 8";
    refs.banner.classList.toggle("is-ready", state.status === "ready");
    refs.banner.classList.toggle("is-lost", state.status === "lost");

    var statusText = "Соберите 8 криокристаллов за 5 минут.";
    var buttonText = "Начать миссию";

    if (state.status === "playing") {
      statusText = isPaused()
        ? "Пауза · " + total + "/8 · таймер остановлен"
        : "Миссия идёт · осталось " + formatTime(state.remainingMs) + " · " + total + "/8";
      buttonText = "Продолжить";
    } else if (state.status === "ready") {
      statusText = "Все кристаллы собраны. Сигнал готов к запуску.";
      buttonText = "Запустить сияние";
    } else if (state.status === "won") {
      statusText = "Сигнал восстановлен. Новогоднее сияние горит над Арктикой.";
      buttonText = "Играть снова";
    } else if (state.status === "lost") {
      statusText = "Связь потеряна. Попробуйте снова — время ещё есть.";
      buttonText = "Играть снова";
    }

    refs.bannerStatus.textContent = statusText;
    refs.bannerBtn.querySelector("span").textContent = buttonText;
  }

  function renderPanel() {
    if (!refs.modules) return;

    refs.modules.innerHTML = ORDER.map(function (key) {
      var module = MODULES[key];
      var count = state.crystals[key].length;
      var complete = count >= 2;
      return (
        '<article class="quest-module' + (complete ? " is-complete" : "") + '">' +
        '<span class="quest-module-icon"><svg class="icon"><use href="#' + module.icon + '"></use></svg></span>' +
        "<div>" +
        "<h4>" + module.label + "</h4>" +
        "<p>" + module.hint + "</p>" +
        "</div>" +
        '<span class="quest-module-count">' + count + " / 2" + (complete ? " ✓" : "") + "</span>" +
        '<span class="quest-module-bar"><span style="width:' + (count / 2) * 100 + '%"></span></span>' +
        "</article>"
      );
    }).join("");

    var statusLabels = {
      idle: "Ожидает запуска",
      playing: "Миссия идёт",
      ready: "Сигнал готов",
      won: "Сигнал восстановлен",
      lost: "Связь потеряна"
    };
    var timeLabel =
      state.status === "playing" || state.status === "ready"
        ? formatTime(state.remainingMs)
        : "—";
    var bestLabel = state.best ? state.best.score + " очков" : "пока нет";

    refs.panelStats.innerHTML =
      '<div class="quest-stat"><span>Статус</span><strong>' + statusLabels[state.status] + "</strong></div>" +
      '<div class="quest-stat"><span>Кристаллы</span><strong>' + totalCrystals() + " / 8</strong></div>" +
      '<div class="quest-stat"><span>Модули</span><strong>' + completedModules() + " / 4</strong></div>" +
      '<div class="quest-stat"><span>Осталось</span><strong>' + timeLabel + "</strong></div>" +
      '<div class="quest-stat quest-stat--accent"><span>Рекорд</span><strong>' + bestLabel + "</strong></div>";

    var primaryText = "Начать миссию";
    if (state.status === "playing") primaryText = "Продолжить";
    else if (state.status === "ready") primaryText = "Запустить сияние";
    else if (state.status === "won" || state.status === "lost") primaryText = "Играть снова";

    refs.panelPrimary.querySelector("span").textContent = primaryText;
    refs.panelRestart.hidden = !(state.status === "playing" || state.status === "ready");
  }

  function renderBadge() {
    if (!refs.badge) return;
    var total = totalCrystals();
    var labels = { idle: "!", playing: String(total), ready: "✓", won: "★", lost: "!" };
    refs.badge.textContent = labels[state.status] || "!";
    refs.badge.dataset.state = state.status;
  }

  function renderAll() {
    renderHud();
    renderBanner();
    renderPanel();
    renderBadge();
  }

  /* ---------- Результат ---------- */

  function addConfetti() {
    if (!refs.confetti) return;
    refs.confetti.innerHTML = "";
    var colors = ["#7ef0d0", "#a5e0ff", "#a78bfa", "#ffe9a8", "#e2f7ff"];
    for (var i = 0; i < 30; i += 1) {
      var piece = document.createElement("span");
      piece.style.left = Math.random() * 100 + "%";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = Math.random() * 0.9 + "s";
      piece.style.setProperty("--drift", Math.round(Math.random() * 160 - 80) + "px");
      piece.style.width = Math.random() > 0.5 ? "5px" : "8px";
      refs.confetti.appendChild(piece);
    }
  }

  function showResult(won, isRecord) {
    if (!refs.result) return;

    var total = totalCrystals();
    var modules = completedModules();
    var elapsed = Math.max(0, DURATION + state.bonusMs - state.remainingMs);

    refs.result.classList.toggle("is-win", won);
    refs.result.classList.toggle("is-loss", !won);
    refs.resultKicker.textContent = won
      ? "Миссия завершена · 31 декабря 2099"
      : "Связь потеряна · сигнал не восстановлен";
    refs.resultTitle.textContent = won ? "Сигнал восстановлен" : "Метель победила";
    refs.resultText.textContent = won
      ? "Цифровое полярное сияние снова горит над Мурманском. Новогодняя иллюминация Арктики включена, а данные станции POLARIS в безопасности."
      : "Магнитная буря оборвала канал раньше времени. Криокристаллы рассеялись по обсерватории — соберите их ещё раз и запустите сияние.";
    refs.resultEmblem.innerHTML =
      '<svg class="icon"><use href="#' + (won ? "icon-spark" : "icon-snow") + '"></use></svg>';

    refs.resultStats.innerHTML =
      '<div><span>Кристаллы</span><strong>' + total + " / 8</strong></div>" +
      '<div><span>Модули</span><strong>' + modules + " / 4</strong></div>" +
      '<div><span>Время</span><strong>' + formatTime(elapsed) + "</strong></div>" +
      '<div><span>Очки</span><strong>' + state.score + "</strong></div>";

    refs.resultBest.textContent = isRecord
      ? "Новый рекорд! Лучший результат: " + state.score + " очков."
      : state.best
        ? "Лучший результат: " + state.best.score + " очков."
        : "";

    refs.resultAgain.querySelector("span").textContent = won
      ? "Играть снова"
      : "Попробовать снова";

    if (won) addConfetti();
    else refs.confetti.innerHTML = "";

    renderAll();
    if (window.Polaris) window.Polaris.openOverlay(refs.result);
  }

  function calculateScore() {
    return (
      totalCrystals() * 100 +
      completedModules() * 100 +
      Math.floor(state.remainingMs / 1000) * 5
    );
  }

  function finishMission() {
    if (state.status !== "ready") return;

    state.status = "won";
    state.manualPaused = false;
    state.score = calculateScore();
    var isRecord = !state.best || state.score > state.best.score;

    if (isRecord) {
      state.best = {
        score: state.score,
        remainingMs: Math.round(state.remainingMs),
        date: new Date().toISOString()
      };
      writeBest(state.best);
    }

    document.body.classList.remove("quest-active");
    document.body.classList.add("quest-victory");
    window.clearTimeout(victoryTimer);
    victoryTimer = window.setTimeout(function () {
      document.body.classList.remove("quest-victory");
    }, 6500);

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
      window.Polaris.toast("Полярный сигнал восстановлен!");
    }

    playSound("win");
    showResult(true, isRecord);
  }

  function loseMission() {
    if (state.status !== "playing") return;

    state.status = "lost";
    state.manualPaused = false;
    state.remainingMs = 0;
    state.score = totalCrystals() * 100;

    document.body.classList.remove("quest-active");
    document.body.classList.remove("quest-victory");

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
      window.Polaris.toast("Связь потеряна. Попробуйте снова!");
    }

    playSound("lose");
    showResult(false, false);
  }

  /* ---------- Игровой цикл ---------- */

  function loop() {
    var now = Date.now();
    var delta = now - state.lastTick;
    state.lastTick = now;

    if (state.status === "playing") {
      var paused = isPaused();

      if (!paused) {
        state.remainingMs -= delta;
        if (state.remainingMs <= 0) {
          state.remainingMs = 0;
          renderTimer();
          loseMission();
          return;
        }
      }

      renderTimer();
      renderBanner();

      if (paused !== state.lastPaused) {
        state.lastPaused = paused;
        renderHud();
      }
    }
  }

  /* ---------- Действия ---------- */

  function startMission() {
    state.status = "playing";
    state.remainingMs = DURATION;
    state.bonusMs = 0;
    state.manualPaused = false;
    state.startedAt = Date.now();
    state.lastTick = Date.now();
    state.lastPaused = null;
    state.score = 0;
    state.crystals = {
      sky: [],
      solar: [],
      observatory: [],
      gallery: []
    };

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
      window.Polaris.showRoute("home");
      window.Polaris.toast("Миссия началась: соберите 8 криокристаллов");
    }

    document.body.classList.remove("quest-victory");
    refs.result.classList.remove("is-win", "is-loss");
    refs.confetti.innerHTML = "";
    renderAll();
    pulseHud();
    playSound("start");
  }

  function restartMission() {
    var needsConfirm = state.status === "playing" || state.status === "ready";
    if (needsConfirm) {
      var ok = window.confirm("Начать миссию заново? Собранные криокристаллы будут потеряны.");
      if (!ok) return;
    }
    startMission();
  }

  function togglePause() {
    if (state.status !== "playing") return;
    state.manualPaused = !state.manualPaused;
    state.lastTick = Date.now();
    renderAll();
    if (window.Polaris) {
      window.Polaris.toast(
        state.manualPaused ? "Пауза: таймер остановлен" : "Продолжаем миссию"
      );
    }
  }

  function openPanel() {
    if (!refs.panel) return;
    renderPanel();
    if (window.Polaris) window.Polaris.openOverlay(refs.panel);
  }

  function onPrimaryAction() {
    if (state.status === "idle" || state.status === "won" || state.status === "lost") {
      startMission();
    } else if (state.status === "ready") {
      if (window.Polaris) window.Polaris.closeOverlays(true);
      finishMission();
    } else if (window.Polaris) {
      window.Polaris.closeOverlays();
    }
  }

  function onDiscover(event) {
    var detail = event && event.detail;
    if (!detail || state.status !== "playing") return;

    if (state.manualPaused) {
      if (window.Polaris) window.Polaris.toast("Миссия на паузе. Нажмите «Продолжить».");
      return;
    }

    var moduleKey = detail.module;
    if (!MODULES[moduleKey]) return;

    var id = String(detail.id || "");
    if (!id) return;

    var title = String(detail.title || MODULES[moduleKey].label);
    var list = state.crystals[moduleKey];

    if (list.indexOf(id) >= 0) {
      if (window.Polaris) window.Polaris.toast("Этот кристалл уже в коллекторе");
      return;
    }

    if (list.length >= 2) {
      if (window.Polaris) {
        window.Polaris.toast("Модуль «" + MODULES[moduleKey].label + "» уже стабилизирован");
      }
      return;
    }

    list.push(id);

    var total = totalCrystals();
    var moduleComplete = list.length >= 2;

    if (moduleComplete) {
      state.bonusMs += MODULE_BONUS;
      state.remainingMs += MODULE_BONUS;
    }

    if (total >= 8) {
      state.status = "ready";
      state.manualPaused = false;
      if (window.Polaris) {
        window.Polaris.toast("Все 8 криокристаллов собраны! Запустите полярное сияние.");
      }
      playSound("ready");
    } else if (moduleComplete) {
      if (window.Polaris) {
        window.Polaris.toast(
          "Модуль «" + MODULES[moduleKey].label + "» стабилизирован · +15 секунд"
        );
      }
      playSound("module");
    } else {
      if (window.Polaris) {
        window.Polaris.toast("+1 криокристалл · " + title);
      }
      playSound("crystal");
    }

    pulseHud();
    renderAll();
  }

  /* ---------- Инициализация ---------- */

  function init() {
    refs.hud = byId("questHud");
    refs.timer = byId("questTimer");
    refs.crystals = byId("questCrystals");
    refs.hudCount = byId("questHudCount");
    refs.hudFill = byId("questHudFill");
    refs.hudTask = byId("questHudTask");
    refs.pauseBtn = byId("questPauseBtn");
    refs.finishBtn = byId("questFinish");
    refs.openHud = byId("questOpenHud");
    refs.badge = byId("questBadge");
    refs.banner = byId("questBanner");
    refs.bannerCount = byId("questBannerCount");
    refs.bannerStatus = byId("questBannerStatus");
    refs.bannerBtn = byId("questBannerBtn");
    refs.panel = byId("questOverlay");
    refs.modules = byId("questModules");
    refs.panelStats = byId("questPanelStats");
    refs.panelPrimary = byId("questPanelPrimary");
    refs.panelRestart = byId("questPanelRestart");
    refs.result = byId("questResultOverlay");
    refs.resultKicker = byId("questResultKicker");
    refs.resultTitle = byId("questResultTitle");
    refs.resultText = byId("questResultText");
    refs.resultStats = byId("questResultStats");
    refs.resultBest = byId("questResultBest");
    refs.resultAgain = byId("questResultAgain");
    refs.resultEmblem = byId("questResultEmblem");
    refs.confetti = byId("questConfetti");

    if (!refs.hud || !refs.panel || !refs.result) return;

    // Шкала из восьми кристаллов.
    if (refs.crystals) {
      refs.crystals.innerHTML = new Array(9).join('<span class="quest-crystal"></span>');
    }

    document.addEventListener("polaris:discover", onDiscover);

    document.addEventListener("click", function (event) {
      var trigger = event.target.closest("[data-quest-open]");
      if (!trigger) return;
      event.preventDefault();
      openPanel();
    });

    var openQuest = byId("openQuest");
    if (openQuest) openQuest.addEventListener("click", openPanel);

    if (refs.openHud) refs.openHud.addEventListener("click", openPanel);
    if (refs.pauseBtn) refs.pauseBtn.addEventListener("click", togglePause);
    if (refs.finishBtn) refs.finishBtn.addEventListener("click", finishMission);
    if (refs.bannerBtn) refs.bannerBtn.addEventListener("click", onPrimaryAction);
    if (refs.panelPrimary) refs.panelPrimary.addEventListener("click", onPrimaryAction);
    if (refs.panelRestart) refs.panelRestart.addEventListener("click", restartMission);
    if (refs.resultAgain) refs.resultAgain.addEventListener("click", startMission);

    document.addEventListener("visibilitychange", function () {
      state.lastTick = Date.now();
      if (state.status === "playing") {
        renderHud();
        renderBanner();
      }
    });

    renderAll();
    timerId = window.setInterval(loop, 250);
  }

  window.PolarisQuest = {
    start: startMission,
    open: openPanel,
    restart: restartMission,
    discover: function (module, id, title) {
      onDiscover({ detail: { module: module, id: id, title: title } });
    },
    finish: finishMission,
    getState: function () {
      return {
        status: state.status,
        remainingMs: Math.max(0, Math.round(state.remainingMs)),
        bonusMs: state.bonusMs,
        crystals: {
          sky: state.crystals.sky.slice(),
          solar: state.crystals.solar.slice(),
          observatory: state.crystals.observatory.slice(),
          gallery: state.crystals.gallery.slice()
        },
        score: state.score,
        best: state.best
      };
    },
    setRemaining: function (ms) {
      state.remainingMs = Math.max(0, Number(ms) || 0);
      renderHud();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
