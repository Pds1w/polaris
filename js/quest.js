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
  var SIGNAL_TIME = 15000;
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

  // Мини-игра «Стабилизация сигнала».
  var signal = {
    open: false,
    startedAt: 0,
    left: SIGNAL_TIME,
    locked: [false, false, false],
    offsets: [0, 0.7, 1.4],
    markers: [],
    tracks: [],
    raf: 0
  };

  var logLines = [{ text: "канал POLARIS активен", kind: "ok" }];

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
      lock: [
        [1046, 0, 0.07, "sine", 0.022],
        [1568, 0.055, 0.1, "sine", 0.018]
      ],
      miss: [
        [220, 0, 0.12, "square", 0.012],
        [165, 0.1, 0.16, "square", 0.01]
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

  /* ---------- Системный лог ---------- */

  function hideToast() {
    var node = document.getElementById("toast");
    if (node) node.classList.remove("is-visible");
  }

  function renderLog() {
    if (!refs.log) return;
    refs.log.innerHTML = logLines
      .map(function (line) {
        var tag = line.kind === "warn" ? "[!]" : line.kind === "error" ? "[X]" : "[OK]";
        return '<p class="is-' + line.kind + '"><span>' + tag + "</span>" + line.text + "</p>";
      })
      .join("");
  }

  function logEvent(text, kind) {
    logLines.push({ text: text, kind: kind || "ok" });
    if (logLines.length > 3) logLines.shift();
    renderLog();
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

    var percent = Math.round((total / 8) * 100);
    if (refs.hudSignal) {
      refs.hudSignal.textContent = "SIGNAL " + (percent < 10 ? "0" : "") + percent + "%";
    }
    if (refs.hudNodes) {
      refs.hudNodes.textContent = "NODE " + (total < 10 ? "0" : "") + total + "/08";
    }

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
      '<div class="quest-stat"><span>Кристаллы · модули</span><strong>' + totalCrystals() + " / 8 · " + completedModules() + " / 4</strong></div>" +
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

  /* ---------- Стабилизация сигнала ---------- */

  function signalPosition(index, elapsed) {
    var speed = 0.00028 + index * 0.00007;
    var phase = elapsed * speed + signal.offsets[index];
    var wave = Math.abs((phase % 2) - 1);
    return 8 + wave * 84;
  }

  function buildSignalTracks() {
    if (!refs.signalTracks) return;

    refs.signalTracks.innerHTML = signal.locked
      .map(function (locked, index) {
        var stateText = locked ? "захвачен" : index === 0 ? "активен" : "ожидание";
        return (
          '<div class="signal-track' + (index === 0 ? " is-active" : "") + '">' +
          '<div class="signal-track-top">' +
          "<span>Канал 0" + (index + 1) + "</span>" +
          '<span class="signal-track-state">' + stateText + "</span>" +
          "</div>" +
          '<div class="signal-track-bar">' +
          '<span class="signal-zone"></span>' +
          '<span class="signal-marker"></span>' +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    signal.tracks = refs.signalTracks.querySelectorAll(".signal-track");
    signal.markers = refs.signalTracks.querySelectorAll(".signal-marker");
  }

  function openSignal() {
    if (state.status !== "ready" || signal.open) return;

    hideToast();
    signal.open = true;
    signal.startedAt = 0;
    signal.left = SIGNAL_TIME;
    signal.locked = [false, false, false];
    buildSignalTracks();

    if (refs.signalTimer) {
      refs.signalTimer.textContent = "15.0";
      refs.signalTimer.classList.remove("is-low");
    }
    if (refs.signalHint) {
      refs.signalHint.textContent =
        "Канал 01 · нажмите «Зафиксировать», когда маркер в зелёной зоне.";
    }

    logEvent("протокол «Полярное сияние» запущен", "ok");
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
      refs.signalTimer.classList.toggle("is-low", signal.left <= 5000);
    }

    for (var i = 0; i < signal.markers.length; i += 1) {
      if (signal.locked[i]) {
        signal.markers[i].style.left = "50%";
      } else {
        signal.markers[i].style.left = signalPosition(i, elapsed).toFixed(1) + "%";
      }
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
    if (!signal.open) return;

    var index = signal.locked.indexOf(false);
    if (index < 0) return;

    var elapsed = performance.now() - signal.startedAt;
    var position = signalPosition(index, elapsed);
    var track = signal.tracks[index];

    if (Math.abs(position - 50) <= 11) {
      signal.locked[index] = true;
      track.classList.remove("is-active", "is-miss");
      track.classList.add("is-locked");
      track.querySelector(".signal-track-state").textContent = "захвачен";

      playSound("lock");
      logEvent("канал 0" + (index + 1) + " стабилизирован", "ok");

      var next = signal.locked.indexOf(false);
      if (next < 0) {
        successSignal();
      } else {
        signal.tracks[next].classList.add("is-active");
        signal.tracks[next].querySelector(".signal-track-state").textContent = "активен";
        if (refs.signalHint) {
          refs.signalHint.textContent =
            "Канал 0" + (next + 1) + " · держите маркер в зелёной зоне.";
        }
      }
    } else {
      track.classList.remove("is-miss");
      void track.offsetWidth;
      track.classList.add("is-miss");
      playSound("miss");
      if (refs.signalHint) {
        refs.signalHint.textContent = "Промах · попробуйте снова, время идёт.";
      }
      logEvent("промах · канал 0" + (index + 1) + " не захвачен", "warn");
    }
  }

  function successSignal() {
    stopSignal();
    if (refs.signalHint) refs.signalHint.textContent = "Сигнал стабилен. Сияние запускается…";
    logEvent("сигнал стабилен · сияние включено", "ok");

    window.setTimeout(function () {
      if (window.Polaris) window.Polaris.closeOverlays(true);
      finishMission();
    }, 600);
  }

  function failSignal() {
    stopSignal();

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
      window.Polaris.toast("Сигнал сорвался. Попробуйте стабилизировать ещё раз.");
    }

    logEvent("сигнал сорвался · канал сброшен", "warn");
    playSound("miss");
    pulseHud();
    renderAll();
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

  function buildGarland() {
    if (!refs.garland) return;

    var colors = ["#7ef0d0", "#ffe9a8", "#a78bfa", "#a5e0ff"];
    var html = "";

    for (var i = 0; i < 14; i += 1) {
      var color = colors[i % colors.length];
      html +=
        '<i style="background:' + color +
        ";box-shadow:0 0 9px " + color +
        ";animation-delay:" + (i * 0.09).toFixed(2) + 's"></i>';
    }

    refs.garland.innerHTML = html;
  }

  function showResult(won, isRecord) {
    if (!refs.result) return;

    hideToast();
    var total = totalCrystals();
    var modules = completedModules();
    var elapsed = Math.max(0, DURATION + state.bonusMs - state.remainingMs);

    refs.result.classList.toggle("is-win", won);
    refs.result.classList.toggle("is-loss", !won);
    refs.resultKicker.textContent = won
      ? "Протокол выполнен · 31 декабря 2099"
      : "Связь потеряна · сигнал не восстановлен";
    refs.resultTitle.textContent = won ? "Сигнал восстановлен" : "Метель победила";
    refs.resultText.textContent = won
      ? "Цифровое полярное сияние снова горит над Мурманском. Новогодняя иллюминация Арктики включена, а данные станции POLARIS в безопасности."
      : "Магнитная буря оборвала канал раньше времени. Криокристаллы рассеялись по обсерватории — соберите их ещё раз и запустите сияние.";

    if (refs.newyear) refs.newyear.hidden = !won;
    if (refs.garland) refs.garland.hidden = !won;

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
    }, 6500);

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
    }

    logEvent("протокол выполнен · 2100", "ok");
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

    if (window.Polaris) {
      window.Polaris.closeOverlays(true);
    }

    logEvent("связь потеряна · канал закрыт", "error");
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

    stopSignal();
    logLines = [{ text: "миссия запущена · 05:00", kind: "ok" }];
    renderLog();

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
      openSignal();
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
      logEvent("кристалл уже в коллекторе", "warn");
      return;
    }

    if (list.length >= 2) {
      if (window.Polaris) {
        window.Polaris.toast("Модуль «" + MODULES[moduleKey].label + "» уже стабилизирован");
      }
      logEvent("модуль уже стабилизирован", "warn");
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
      logEvent("все кристаллы собраны · сигнал готов", "ok");
      playSound("ready");
    } else if (moduleComplete) {
      if (window.Polaris) {
        window.Polaris.toast(
          "Модуль «" + MODULES[moduleKey].label + "» стабилизирован · +15 секунд"
        );
      }
      logEvent("модуль «" + MODULES[moduleKey].label + "» +15 с", "ok");
      playSound("module");
    } else {
      if (window.Polaris) {
        window.Polaris.toast("+1 криокристалл · " + title);
      }
      logEvent("+1 кристалл · " + title, "ok");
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
    refs.hudSignal = byId("questSignal");
    refs.hudNodes = byId("questNodes");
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
    refs.garland = byId("questGarland");
    refs.newyear = byId("questNewYear");
    refs.log = byId("questLog");
    refs.signal = byId("signalOverlay");
    refs.signalTracks = byId("signalTracks");
    refs.signalTimer = byId("signalTimer");
    refs.signalHint = byId("signalHint");
    refs.signalLock = byId("signalLock");
    refs.signalCancel = byId("signalCancel");

    if (!refs.hud || !refs.panel || !refs.result || !refs.signal) return;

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
    if (refs.finishBtn) refs.finishBtn.addEventListener("click", openSignal);
    if (refs.bannerBtn) refs.bannerBtn.addEventListener("click", onPrimaryAction);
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

    var signalHiddenAt = 0;
    document.addEventListener("visibilitychange", function () {
      state.lastTick = Date.now();

      if (state.status === "playing") {
        renderHud();
        renderBanner();
      }

      // Пока вкладка скрыта, мини-игра не должна сгорать.
      if (signal.open) {
        if (document.hidden) {
          signalHiddenAt = performance.now();
        } else if (signalHiddenAt) {
          signal.startedAt += performance.now() - signalHiddenAt;
          signalHiddenAt = 0;
        }
      }
    });

    buildGarland();
    renderLog();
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
        locked: signal.locked.slice()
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
