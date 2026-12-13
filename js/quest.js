/* ==========================================================================
   POLARIS — миссия «Полярный сигнал»
   Восемь кристаллов в четырёх разделах и простая мини-игра на реакцию.
   ========================================================================== */

(function () {
  "use strict";

  var MODULES = {
    sky: {
      label: "Карта неба",
      icon: "icon-telescope",
      hint: "Выберите 2 разных объекта"
    },
    solar: {
      label: "Солнечная система",
      icon: "icon-planet",
      hint: "Откройте 2 разные планеты"
    },
    observatory: {
      label: "Наблюдения",
      icon: "icon-moon",
      hint: "Измените дату Луны и выберите город"
    },
    gallery: {
      label: "Галерея",
      icon: "icon-gallery",
      hint: "Откройте 2 разных снимка"
    }
  };

  var ORDER = ["sky", "solar", "observatory", "gallery"];
  var DURATION = 5 * 60 * 1000;
  var MODULE_BONUS = 15 * 1000;
  var SIGNAL_TIME = 10 * 1000;
  var BEST_KEY = "polaris:quest-best";
  // TODO: сохранять активную миссию, сейчас при перезагрузке она сбрасывается.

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
    crystals: { sky: [], solar: [], observatory: [], gallery: [] }
  };

  var refs = {};
  var timerId = null;
  var pulseTimer = null;
  var victoryTimer = null;
  var audioCtx = null;

  var signal = {
    open: false,
    startedAt: 0,
    left: SIGNAL_TIME,
    locked: false,
    raf: 0,
    hiddenAt: 0
  };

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
    var total = Math.max(0, Math.ceil(ms / 1000));
    var minutes = Math.floor(total / 60);
    var seconds = total % 60;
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
    void refs.hud.offsetWidth;
    refs.hud.classList.add("is-pulse");
    window.clearTimeout(pulseTimer);
    pulseTimer = window.setTimeout(function () {
      refs.hud.classList.remove("is-pulse");
    }, 500);
  }

  function hideToast() {
    var node = byId("toast");
    if (node) node.classList.remove("is-visible");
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
    gain.gain.exponentialRampToValueAtTime(volume || 0.03, at + 0.02);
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
      start: [[520, 0, 0.1], [780, 0.09, 0.14]],
      crystal: [[880, 0, 0.08], [1320, 0.06, 0.13]],
      module: [[660, 0, 0.1], [880, 0.09, 0.1], [1100, 0.18, 0.16]],
      ready: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.24]],
      lock: [[1046, 0, 0.07], [1568, 0.06, 0.1]],
      miss: [[220, 0, 0.12], [165, 0.1, 0.16]],
      win: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3]],
      lose: [[330, 0, 0.18], [262, 0.16, 0.2], [196, 0.34, 0.3]]
    };

    (patterns[kind] || []).forEach(function (note) {
      tone(context, note[0], note[1], note[2], "triangle", 0.025);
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
    refs.timer.textContent = paused ? "Пауза" : formatTime(state.remainingMs);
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
      refs.hudTask.textContent = "Все кристаллы собраны. Нажмите «Запустить сияние».";
    } else if (state.manualPaused) {
      refs.hudTask.textContent = "Пауза. Продолжите, когда будете готовы.";
    } else if (hasOpenOverlay()) {
      refs.hudTask.textContent = "Таймер остановлен, пока открыто окно.";
    } else if (moduleKey) {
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

    var statusText = "Соберите 8 кристаллов за 5 минут.";
    var buttonText = "Начать миссию";

    if (state.status === "playing") {
      statusText = isPaused()
        ? "Пауза · " + total + "/8"
        : "Осталось " + formatTime(state.remainingMs) + " · " + total + "/8";
      buttonText = "Прогресс";
    } else if (state.status === "ready") {
      statusText = "Все кристаллы собраны. Пора включать подсветку.";
      buttonText = "Запустить сияние";
    } else if (state.status === "won") {
      statusText = "Подсветка включена. Можно играть снова.";
      buttonText = "Играть снова";
    } else if (state.status === "lost") {
      statusText = "Время вышло. Попробуйте ещё раз.";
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
    var labels = { idle: "", playing: String(total), ready: "✓", won: "★", lost: "!" };
    refs.badge.textContent = labels[state.status] || "";
    refs.badge.dataset.state = state.status;
  }

  function renderAll() {
    renderHud();
    renderBanner();
    renderPanel();
    renderBadge();
  }

  /* ---------- Мини-игра ---------- */

  function signalPosition(elapsed) {
    var wave = Math.abs(((elapsed * 0.00038) % 2) - 1);
    return 8 + wave * 84;
  }

  function openSignal() {
    if (state.status !== "ready" || signal.open) return;

    hideToast();
    signal.open = true;
    signal.startedAt = 0;
    signal.left = SIGNAL_TIME;
    signal.locked = false;
    signal.hiddenAt = 0;

    if (refs.signalTimer) refs.signalTimer.textContent = "10.0";
    if (refs.signalTimer) refs.signalTimer.classList.remove("is-low");
    if (refs.signalHint) refs.signalHint.textContent = "Нажмите кнопку, когда маркер окажется в зелёной зоне.";
    if (refs.signalTrack) refs.signalTrack.classList.remove("is-locked", "is-miss");
    if (refs.signalMarker) refs.signalMarker.style.left = "8%";

    playSound("ready");
    if (window.Polaris) window.Polaris.openOverlay(refs.signal);
    signal.raf = window.requestAnimationFrame(loopSignal);
  }

  function loopSignal(now) {
    if (!signal.open || !refs.signal || !refs.signal.classList.contains("is-open")) {
      stopSignal();
      return;
    }

    if (!signal.startedAt) signal.startedAt = now;
    var elapsed = now - signal.startedAt;
    signal.left = Math.max(0, SIGNAL_TIME - elapsed);

    if (refs.signalTimer) {
      refs.signalTimer.textContent = (signal.left / 1000).toFixed(1);
      refs.signalTimer.classList.toggle("is-low", signal.left <= 3000);
    }

    if (refs.signalMarker && !signal.locked) {
      refs.signalMarker.style.left = signalPosition(elapsed).toFixed(1) + "%";
    }

    if (signal.left <= 0) {
      failSignal();
      return;
    }

    signal.raf = window.requestAnimationFrame(loopSignal);
  }

  function stopSignal() {
    signal.open = false;
    if (signal.raf) window.cancelAnimationFrame(signal.raf);
    signal.raf = 0;
  }

  function lockSignal() {
    if (!signal.open || signal.locked) return;

    var elapsed = performance.now() - signal.startedAt;
    var position = signalPosition(elapsed);

    if (Math.abs(position - 50) <= 10) {
      signal.locked = true;
      if (refs.signalMarker) refs.signalMarker.style.left = "50%";
      if (refs.signalTrack) refs.signalTrack.classList.add("is-locked");
      if (refs.signalHint) refs.signalHint.textContent = "Сигнал стабилен. Включаем подсветку…";
      playSound("lock");
      successSignal();
    } else {
      playSound("miss");
      if (refs.signalTrack) {
        refs.signalTrack.classList.remove("is-miss");
        void refs.signalTrack.offsetWidth;
        refs.signalTrack.classList.add("is-miss");
      }
      if (refs.signalHint) refs.signalHint.textContent = "Промах. Попробуйте ещё раз, время идёт.";
    }
  }

  function successSignal() {
    stopSignal();
    window.setTimeout(function () {
      if (window.Polaris) window.Polaris.closeOverlays(true);
      finishMission();
    }, 600);
  }

  function failSignal() {
    stopSignal();
    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
      window.Polaris.toast("Не получилось. Попробуйте стабилизировать сигнал ещё раз.");
    }
    playSound("miss");
    renderAll();
  }

  /* ---------- Результат ---------- */

  function addConfetti() {
    if (!refs.confetti) return;
    refs.confetti.innerHTML = "";
    var colors = ["#a5e0ff", "#7ec8e3", "#ffd98a", "#c3b6ff"];
    for (var i = 0; i < 18; i += 1) {
      var piece = document.createElement("span");
      piece.style.left = Math.random() * 100 + "%";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = Math.random() * 0.8 + "s";
      piece.style.setProperty("--drift", Math.round(Math.random() * 120 - 60) + "px");
      refs.confetti.appendChild(piece);
    }
  }

  function showResult(won, isRecord) {
    if (!refs.result) return;

    hideToast();
    var total = totalCrystals();
    var modules = completedModules();
    var elapsed = Math.max(0, DURATION + state.bonusMs - state.remainingMs);

    refs.result.classList.toggle("is-win", won);
    refs.result.classList.toggle("is-loss", !won);
    refs.resultKicker.textContent = won ? "Миссия выполнена" : "Время вышло";
    refs.resultTitle.textContent = won ? "Сигнал восстановлен" : "Миссия провалена";
    refs.resultText.textContent = won
      ? "Подсветка станции включена. Данные собраны, можно встречать Новый год."
      : "Пять минут прошли, кристаллы снова разлетелись по обсерватории. Попробуйте ещё раз.";

    refs.resultEmblem.innerHTML =
      '<svg class="icon"><use href="#' + (won ? "icon-spark" : "icon-snow") + '"></use></svg>';

    refs.resultStats.innerHTML =
      '<div><span>Кристаллы</span><strong>' + total + " / 8</strong></div>" +
      '<div><span>Разделы</span><strong>' + modules + " / 4</strong></div>" +
      '<div><span>Время</span><strong>' + formatTime(elapsed) + "</strong></div>" +
      '<div><span>Очки</span><strong>' + state.score + "</strong></div>";

    refs.resultBest.textContent = isRecord
      ? "Новый рекорд: " + state.score + " очков."
      : state.best
        ? "Лучший результат: " + state.best.score + " очков."
        : "";

    refs.resultAgain.querySelector("span").textContent = won ? "Играть снова" : "Попробовать снова";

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

    stopSignal();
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
    }, 6000);

    if (window.Polaris) window.Polaris.closeOverlays(true);
    playSound("win");
    showResult(true, isRecord);
  }

  function loseMission() {
    if (state.status !== "playing") return;

    stopSignal();
    state.status = "lost";
    state.manualPaused = false;
    state.remainingMs = 0;
    state.score = totalCrystals() * 100;

    document.body.classList.remove("quest-active");
    document.body.classList.remove("quest-victory");

    if (window.Polaris) window.Polaris.closeOverlays(true);
    playSound("lose");
    showResult(false, false);
  }

  /* ---------- Игровой цикл ---------- */

  function loop() {
    var now = Date.now();
    var delta = now - state.lastTick;
    state.lastTick = now;

    if (state.status !== "playing") return;

    var paused = isPaused();

    if (!paused) {
      state.remainingMs -= delta;
      if (state.remainingMs <= 0) {
        state.remainingMs = 0;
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
    state.crystals = { sky: [], solar: [], observatory: [], gallery: [] };

    stopSignal();

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
      window.Polaris.showRoute("home");
      window.Polaris.toast("Миссия началась. Соберите 8 кристаллов.");
    }

    document.body.classList.remove("quest-victory");
    if (refs.result) refs.result.classList.remove("is-win", "is-loss");
    if (refs.confetti) refs.confetti.innerHTML = "";
    renderAll();
    pulseHud();
    playSound("start");
  }

  function restartMission() {
    var needsConfirm = state.status === "playing" || state.status === "ready";
    if (needsConfirm) {
      var ok = window.confirm("Начать заново? Собранные кристаллы пропадут.");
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
      window.Polaris.toast(state.manualPaused ? "Пауза" : "Продолжаем");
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
      openSignal();
    } else if (window.Polaris) {
      window.Polaris.closeOverlays();
    }
  }

  function onDiscover(event) {
    var detail = event && event.detail;
    if (!detail || state.status !== "playing") return;

    if (state.manualPaused) {
      if (window.Polaris) window.Polaris.toast("Миссия на паузе");
      return;
    }

    var moduleKey = detail.module;
    if (!MODULES[moduleKey]) return;

    var id = String(detail.id || "");
    if (!id) return;

    var title = String(detail.title || MODULES[moduleKey].label);
    var list = state.crystals[moduleKey];

    if (list.indexOf(id) >= 0) {
      if (window.Polaris) window.Polaris.toast("Этот объект уже выбран");
      return;
    }

    if (list.length >= 2) {
      if (window.Polaris) window.Polaris.toast("В этом разделе уже всё собрано");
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
      if (window.Polaris) window.Polaris.toast("Все 8 кристаллов собраны. Запустите сияние!");
      playSound("ready");
    } else if (moduleComplete) {
      if (window.Polaris) {
        window.Polaris.toast("Раздел «" + MODULES[moduleKey].label + "» собран · +15 секунд");
      }
      playSound("module");
    } else {
      if (window.Polaris) window.Polaris.toast("+1 кристалл · " + title);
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
    refs.signal = byId("signalOverlay");
    refs.signalTrack = byId("signalTrack");
    refs.signalMarker = byId("signalMarker");
    refs.signalTimer = byId("signalTimer");
    refs.signalHint = byId("signalHint");
    refs.signalLock = byId("signalLock");
    refs.signalCancel = byId("signalCancel");

    if (!refs.hud || !refs.panel || !refs.result || !refs.signal) return;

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
    if (refs.finishBtn) refs.finishBtn.addEventListener("click", openSignal);
    if (refs.bannerBtn) {
      refs.bannerBtn.addEventListener("click", function () {
        if (state.status === "playing") {
          openPanel();
          return;
        }
        onPrimaryAction();
      });
    }
    if (refs.panelPrimary) refs.panelPrimary.addEventListener("click", onPrimaryAction);
    if (refs.panelRestart) refs.panelRestart.addEventListener("click", restartMission);
    if (refs.resultAgain) refs.resultAgain.addEventListener("click", startMission);

    if (refs.signalLock) refs.signalLock.addEventListener("click", lockSignal);
    if (refs.signalCancel) {
      refs.signalCancel.addEventListener("click", function () {
        stopSignal();
        if (window.Polaris) window.Polaris.closeOverlays();
      });
    }

    refs.signal.addEventListener("click", function (event) {
      if (event.target.closest("[data-close]")) stopSignal();
    });

    document.addEventListener("keydown", function (event) {
      if (!signal.open) return;
      if (event.code === "Space") {
        event.preventDefault();
        lockSignal();
      }
      if (event.key === "Escape") stopSignal();
    });

    document.addEventListener("visibilitychange", function () {
      state.lastTick = Date.now();

      if (state.status === "playing") {
        renderHud();
        renderBanner();
      }

      if (!signal.open) return;
      if (document.hidden) {
        signal.hiddenAt = performance.now();
      } else if (signal.hiddenAt) {
        signal.startedAt += performance.now() - signal.hiddenAt;
        signal.hiddenAt = 0;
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
    signal: openSignal,
    lockSignal: lockSignal,
    getSignal: function () {
      return {
        open: signal.open,
        left: Math.max(0, Math.round(signal.left)),
        locked: signal.locked
      };
    },
    setSignalLeft: function (ms) {
      if (!signal.open) return;
      signal.startedAt = performance.now() - (SIGNAL_TIME - Math.max(0, Number(ms) || 0));
    },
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
