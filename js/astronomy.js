/* ==========================================================================
   POLARIS — astronomy.js
   Фазы Луны, восход/закат Солнца и календарь астрономических событий.
   Все расчёты выполняются в браузере, без внешних API.
   ========================================================================== */

(function () {
  "use strict";

  var SYNODIC_MONTH = 29.530588853;
  var NEW_MOON_JD = 2451550.1; // 6 января 2000, 18:14 UTC

  var CITIES = [
    { id: "moscow", name: "Москва", lat: 55.7558, lon: 37.6173, tz: "Europe/Moscow" },
    { id: "spb", name: "Санкт-Петербург", lat: 59.9343, lon: 30.3351, tz: "Europe/Moscow" },
    { id: "murmansk", name: "Мурманск", lat: 68.9585, lon: 33.0827, tz: "Europe/Moscow" },
    { id: "kaliningrad", name: "Калининград", lat: 54.7104, lon: 20.4522, tz: "Europe/Kaliningrad" },
    { id: "kazan", name: "Казань", lat: 55.7963, lon: 49.1088, tz: "Europe/Moscow" },
    { id: "yekaterinburg", name: "Екатеринбург", lat: 56.8389, lon: 60.6057, tz: "Asia/Yekaterinburg" },
    { id: "novosibirsk", name: "Новосибирск", lat: 55.0084, lon: 82.9357, tz: "Asia/Novosibirsk" },
    { id: "sochi", name: "Сочи", lat: 43.5855, lon: 39.7231, tz: "Europe/Moscow" },
    { id: "vladivostok", name: "Владивосток", lat: 43.1155, lon: 131.8855, tz: "Asia/Vladivostok" },
    { id: "reykjavik", name: "Рейкьявик", lat: 64.1466, lon: -21.9426, tz: "Atlantic/Reykjavik" },
    { id: "tromso", name: "Тромсё", lat: 69.6492, lon: 18.9553, tz: "Europe/Oslo" },
    { id: "longyearbyen", name: "Лонгйир", lat: 78.2232, lon: 15.6267, tz: "Arctic/Longyearbyen" }
  ];

  var EVENTS = [
    {
      date: "2026-01-03",
      type: "Метеорный поток",
      title: "Квадрантиды",
      desc: "Первый сильный поток года: до 120 метеоров в час. Радиант находится в созвездии Волопаса."
    },
    {
      date: "2026-02-17",
      type: "Солнечное затмение",
      title: "Кольцеобразное солнечное затмение",
      desc: "Луна закроет Солнце, но не полностью — вокруг диска останется яркое «кольцо». Наблюдается в Антарктиде."
    },
    {
      date: "2026-03-03",
      type: "Лунное затмение",
      title: "Полное лунное затмение",
      desc: "Луна полностью войдёт в тень Земли и приобретёт красноватый оттенок. Видно в Азии, Австралии и Америке."
    },
    {
      date: "2026-03-20",
      type: "Равноденствие",
      title: "Весеннее равноденствие",
      desc: "День и ночь примерно равны по всей планете. Солнце переходит в Северное полушарие неба."
    },
    {
      date: "2026-04-22",
      type: "Метеорный поток",
      title: "Лириды",
      desc: "Спокойный поток с яркими метеорами. Лучшее время наблюдения — после полуночи, вдали от городских огней."
    },
    {
      date: "2026-05-06",
      type: "Метеорный поток",
      title: "Эта-Аквариды",
      desc: "Поток из шлейфа кометы Галлея. Радиант поднимается незадолго до рассвета, в средних широтах видно мало метеоров."
    },
    {
      date: "2026-06-21",
      type: "Солнцестояние",
      title: "Летнее солнцестояние",
      desc: "Самый длинный день в Северном полушарии. За полярным кругом наступает полярный день."
    },
    {
      date: "2026-08-12",
      type: "Солнечное затмение",
      title: "Полное солнечное затмение",
      desc: "Полоса полной фазы пройдёт через Гренландию, Исландию и Испанию. В Европе будет видно частное затмение."
    },
    {
      date: "2026-08-13",
      type: "Метеорный поток",
      title: "Персеиды",
      desc: "Самый популярный летний поток: до 100 метеоров в час. Радиант в созвездии Персея."
    },
    {
      date: "2026-08-28",
      type: "Лунное затмение",
      title: "Частное лунное затмение",
      desc: "Тень Земли закроет часть лунного диска. Затмение увидят жители Америки, Европы и Африки."
    },
    {
      date: "2026-09-23",
      type: "Равноденствие",
      title: "Осеннее равноденствие",
      desc: "Солнце пересекает небесный экватор. В Северном полушарии ночи становятся длиннее дней."
    },
    {
      date: "2026-10-08",
      type: "Метеорный поток",
      title: "Дракониды",
      desc: "Медленные метеоры с радиантом в созвездии Дракона. Иногда поток даёт неожиданные всплески активности."
    },
    {
      date: "2026-10-21",
      type: "Метеорный поток",
      title: "Ориониды",
      desc: "Быстрые метеоры из шлейфа кометы Галлея. Наблюдать лучше перед рассветом."
    },
    {
      date: "2026-11-17",
      type: "Метеорный поток",
      title: "Леониды",
      desc: "Поток с яркими быстрыми метеорами. В отдельные годы даёт настоящие метеорные «бури»."
    },
    {
      date: "2026-12-14",
      type: "Метеорный поток",
      title: "Геминиды",
      desc: "Один из лучших потоков года: до 150 метеоров в час, много ярких болидов. Радиант в Близнецах."
    },
    {
      date: "2026-12-21",
      type: "Солнцестояние",
      title: "Зимнее солнцестояние",
      desc: "Самая длинная ночь в Северном полушарии. На широте Мурманска начинается полярная ночь."
    },
    {
      date: "2026-12-22",
      type: "Метеорный поток",
      title: "Урсиды",
      desc: "Небольшой поток у Северного полюса мира. Метеоры медленные, но хорошо заметны на тёмном небе."
    },
    {
      date: "2027-01-03",
      type: "Метеорный поток",
      title: "Квадрантиды — 2027",
      desc: "Первый поток нового года. Пик короткий, поэтому важно выбрать ясную ночь рядом с датой максимума."
    }
  ];

  var MONTHS_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

  var state = {
    date: new Date(),
    cityId: "moscow",
    eventFilter: "all"
  };

  /* ---------- Математика ---------- */

  function toRad(degrees) {
    return (degrees * Math.PI) / 180;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function mod(value, divisor) {
    return ((value % divisor) + divisor) % divisor;
  }

  function dayOfYear(date) {
    var start = Date.UTC(date.getUTCFullYear(), 0, 1);
    var current = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    return Math.floor((current - start) / 86400000) + 1;
  }

  /* ---------- Луна ---------- */

  // Упрощённая модель: средний синодический месяц без эфемерид.
  // Для учебного проекта точности хватает, для наблюдений — нет.
  function moonInfo(date) {
    var jd = date.getTime() / 86400000 + 2440587.5;
    var age = mod(jd - NEW_MOON_JD, SYNODIC_MONTH);
    var phase = age / SYNODIC_MONTH;
    var illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
    var waxing = phase < 0.5;
    var meta = phaseMeta(phase);

    return {
      age: age,
      phase: phase,
      illumination: illumination,
      waxing: waxing,
      name: meta.name,
      description: meta.description
    };
  }

  function phaseMeta(phase) {
    if (phase < 0.02 || phase > 0.98) {
      return {
        name: "Новолуние",
        description: "Луна находится между Землёй и Солнцем: её обращённая к нам сторона не освещена, поэтому на небе она почти не видна."
      };
    }
    if (phase < 0.23) {
      return {
        name: "Растущий серп",
        description: "Узкий серп появляется на вечернем небе сразу после заката. С каждым днём освещённая часть растёт."
      };
    }
    if (phase < 0.27) {
      return {
        name: "Первая четверть",
        description: "Освещена ровно половина диска — правая сторона. Луна видна вечером и заходит около полуночи."
      };
    }
    if (phase < 0.48) {
      return {
        name: "Растущая Луна",
        description: "Освещённая часть больше половины и продолжает увеличиваться. Луна поднимается всё выше над горизонтом."
      };
    }
    if (phase < 0.52) {
      return {
        name: "Полнолуние",
        description: "Луна и Солнце находятся по разные стороны от Земли. Диск освещён полностью и виден всю ночь."
      };
    }
    if (phase < 0.73) {
      return {
        name: "Убывающая Луна",
        description: "После полнолуния освещённая часть постепенно уменьшается. Луна восходит всё позже и позже."
      };
    }
    if (phase < 0.77) {
      return {
        name: "Последняя четверть",
        description: "Освещена левая половина диска. Луна видна под утро и заходит около полудня."
      };
    }
    return {
      name: "Убывающий серп",
      description: "На рассвете виден тонкий серп левой стороны. Через несколько дней наступит новолуние."
    };
  }

  /**
   * Рисует освещённую часть лунного диска на canvas.
   * phase: 0 — новолуние, 0.25 — первая четверть, 0.5 — полнолуние.
   */
  function drawMoon(canvas, phase) {
    if (!canvas) return;
    var size = 320;
    if (canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
    }

    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    var cx = size / 2;
    var cy = size / 2;
    var radius = size * 0.34;

    // мягкое свечение вокруг диска
    var glow = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius * 1.55);
    glow.addColorStop(0, "rgba(150, 205, 255, 0.22)");
    glow.addColorStop(1, "rgba(150, 205, 255, 0)");
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.55, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // тёмная сторона
    var dark = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
    dark.addColorStop(0, "#16233a");
    dark.addColorStop(1, "#070c16");
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = dark;
    ctx.fill();

    var angle = phase * Math.PI * 2;
    var cosAngle = Math.cos(angle);
    var terminator = Math.abs(cosAngle) * radius;
    var waxing = phase < 0.5;

    // освещённая часть: дуга внешнего края + эллипс терминатора
    ctx.beginPath();
    if (waxing) {
      ctx.arc(cx, cy, radius, -Math.PI / 2, Math.PI / 2, false);
      if (cosAngle > 0) {
        ctx.ellipse(cx, cy, terminator, radius, 0, Math.PI / 2, -Math.PI / 2, true);
      } else {
        ctx.ellipse(cx, cy, terminator, radius, 0, Math.PI / 2, (3 * Math.PI) / 2, false);
      }
    } else {
      ctx.arc(cx, cy, radius, Math.PI / 2, (3 * Math.PI) / 2, false);
      if (cosAngle > 0) {
        ctx.ellipse(cx, cy, terminator, radius, 0, -Math.PI / 2, Math.PI / 2, true);
      } else {
        ctx.ellipse(cx, cy, terminator, radius, 0, -Math.PI / 2, Math.PI / 2, false);
      }
    }
    ctx.closePath();

    var light = ctx.createRadialGradient(
      cx - radius * 0.32,
      cy - radius * 0.34,
      radius * 0.08,
      cx,
      cy,
      radius
    );
    light.addColorStop(0, "#ffffff");
    light.addColorStop(0.5, "#edf7ff");
    light.addColorStop(1, "#b7cde3");
    ctx.fillStyle = light;
    ctx.fill();

    // кратеры и «моря» только на освещённой стороне
    ctx.save();
    ctx.clip();
    var craters = [
      [-0.3, -0.22, 0.1, 0.16],
      [0.08, -0.12, 0.13, 0.12],
      [0.3, 0.12, 0.08, 0.14],
      [-0.12, 0.28, 0.09, 0.12],
      [-0.36, 0.14, 0.06, 0.12],
      [0.02, 0.08, 0.05, 0.1],
      [0.2, -0.32, 0.05, 0.1]
    ];
    craters.forEach(function (crater) {
      ctx.beginPath();
      ctx.arc(cx + crater[0] * radius, cy + crater[1] * radius, crater[2] * radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(110, 136, 168, " + crater[3] + ")";
      ctx.fill();
    });

    // лёгкие светлые пятна
    ctx.beginPath();
    ctx.arc(cx - radius * 0.18, cy + radius * 0.5, radius * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    ctx.fill();
    ctx.restore();

    // тонкий контур
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(190, 220, 245, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /* ---------- Солнце ---------- */

  /**
   * Упрощённый алгоритм NOAA: возвращает восход и закат в UTC
   * для заданной даты и координат.
   */
  function sunTimes(date, lat, lon) {
    var gamma = ((2 * Math.PI) / 365) * (dayOfYear(date) - 1 + 0.5);
    var equationOfTime =
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(gamma) -
        0.032077 * Math.sin(gamma) -
        0.014615 * Math.cos(2 * gamma) -
        0.040849 * Math.sin(2 * gamma));

    var declination =
      0.006918 -
      0.399912 * Math.cos(gamma) +
      0.070257 * Math.sin(gamma) -
      0.006758 * Math.cos(2 * gamma) +
      0.000907 * Math.sin(2 * gamma) -
      0.002697 * Math.cos(3 * gamma) +
      0.00148 * Math.sin(3 * gamma);

    var latRad = toRad(lat);
    var cosHourAngle =
      Math.cos(toRad(90.833)) / (Math.cos(latRad) * Math.cos(declination)) -
      Math.tan(latRad) * Math.tan(declination);

    var base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

    if (cosHourAngle > 1) {
      return { polar: "night", sunrise: null, sunset: null, dayMinutes: 0 };
    }

    if (cosHourAngle < -1) {
      return { polar: "day", sunrise: null, sunset: null, dayMinutes: 1440 };
    }

    var hourAngle = Math.acos(cosHourAngle) * (180 / Math.PI);
    var sunriseMinutes = 720 - 4 * (lon + hourAngle) - equationOfTime;
    var sunsetMinutes = 720 - 4 * (lon - hourAngle) - equationOfTime;

    return {
      polar: null,
      sunrise: new Date(base + sunriseMinutes * 60000),
      sunset: new Date(base + sunsetMinutes * 60000),
      dayMinutes: sunsetMinutes - sunriseMinutes
    };
  }

  function getCity(id) {
    return (
      CITIES.filter(function (city) {
        return city.id === id;
      })[0] || CITIES[0]
    );
  }

  function formatCityTime(date, timeZone) {
    if (!date) return "—";
    return new Intl.DateTimeFormat("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timeZone
    }).format(date);
  }

  function formatDuration(minutes) {
    var total = Math.max(0, Math.round(minutes));
    var hours = Math.floor(total / 60);
    var mins = total % 60;
    return hours + " ч " + String(mins).padStart(2, "0") + " мин";
  }

  function formatDateRu(date, withYear) {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      year: withYear ? "numeric" : undefined
    }).format(date);
  }

  function parseIsoDate(value) {
    var parts = String(value).split("-").map(Number);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }

  function toInputValue(date) {
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  /* ---------- События ---------- */

  function eventStatus(event) {
    var now = new Date();
    var date = parseIsoDate(event.date);
    if (!date) return { key: "past", label: "—", days: 0 };

    var todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var eventUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    var days = Math.round((eventUtc - todayUtc) / 86400000);

    if (days < 0) {
      return { key: "past", label: "Прошло", days: days };
    }
    if (days === 0) {
      return { key: "upcoming", label: "Сегодня", days: 0 };
    }
    return { key: "upcoming", label: "Через " + days + " дн.", days: days };
  }

  function sortedEvents() {
    return EVENTS.slice().sort(function (a, b) {
      return parseIsoDate(a.date) - parseIsoDate(b.date);
    });
  }

  function nextEvent() {
    var today = new Date();
    var start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var upcoming = sortedEvents().filter(function (event) {
      return parseIsoDate(event.date) >= start;
    });
    return upcoming[0] || sortedEvents().slice(-1)[0];
  }

  /* ---------- Рендер: Луна ---------- */

  function renderMoon(date) {
    var info = moonInfo(date);
    var percent = Math.round(info.illumination * 100);

    var nameNode = document.getElementById("moonPhaseName");
    var illumNode = document.getElementById("moonIllum");
    var descNode = document.getElementById("moonDesc");
    var ageNode = document.getElementById("moonAge");
    var dirNode = document.getElementById("moonDirection");
    var canvas = document.getElementById("moonCanvas");

    if (nameNode) nameNode.textContent = info.name;
    if (illumNode) illumNode.textContent = "Освещённость: " + percent + "%";
    if (descNode) {
      descNode.textContent =
        info.description + " Дата расчёта: " + formatDateRu(date, true);
    }
    if (ageNode) ageNode.textContent = "Возраст: " + info.age.toFixed(1) + " сут.";
    if (dirNode) dirNode.textContent = info.waxing ? "Растущая" : "Убывающая";
    drawMoon(canvas, info.phase);
  }

  /* ---------- Рендер: Солнце ---------- */

  function renderSun() {
    var city = getCity(state.cityId);
    var today = new Date();
    var times = sunTimes(today, city.lat, city.lon);

    var sunriseNode = document.getElementById("sunriseValue");
    var sunsetNode = document.getElementById("sunsetValue");
    var dayNode = document.getElementById("dayLengthValue");
    var nightNode = document.getElementById("nightLengthValue");
    var noteNode = document.getElementById("sunNote");
    var dateNode = document.getElementById("sunDate");

    var dayMinutes = times.dayMinutes;
    var nightMinutes = 1440 - dayMinutes;

    if (sunriseNode) sunriseNode.textContent = formatCityTime(times.sunrise, city.tz);
    if (sunsetNode) sunsetNode.textContent = formatCityTime(times.sunset, city.tz);
    if (dayNode) dayNode.textContent = formatDuration(dayMinutes);
    if (nightNode) nightNode.textContent = formatDuration(nightMinutes);

    if (noteNode) {
      if (times.polar === "night") {
        noteNode.textContent = "Полярная ночь: Солнце не поднимается над горизонтом.";
      } else if (times.polar === "day") {
        noteNode.textContent = "Полярный день: Солнце не заходит за горизонт.";
      } else {
        var now = new Date();
        var isDay = now >= times.sunrise && now < times.sunset;
        noteNode.textContent = isDay
          ? "Сейчас в городе светлое время суток."
          : "Сейчас в городе ночь — идеальное время для наблюдений.";
      }
    }

    if (dateNode) {
      var latLabel = Math.abs(city.lat).toFixed(2) + "° " + (city.lat >= 0 ? "с.ш." : "ю.ш.");
      var lonLabel = Math.abs(city.lon).toFixed(2) + "° " + (city.lon >= 0 ? "в.д." : "з.д.");
      dateNode.textContent =
        city.name + " · " + formatDateRu(today, true) + " · " + latLabel + ", " + lonLabel + " · местное время";
    }
  }

  /* ---------- Рендер: события ---------- */

  function renderEvents() {
    var list = document.getElementById("eventsList");
    if (!list) return;

    var events = sortedEvents().map(function (event) {
      return { event: event, status: eventStatus(event) };
    });

    if (state.eventFilter === "upcoming") {
      events = events.filter(function (entry) {
        return entry.status.key === "upcoming";
      });
    } else if (state.eventFilter === "past") {
      events = events.filter(function (entry) {
        return entry.status.key === "past";
      });
    }

    if (!events.length) {
      list.innerHTML = '<p class="search-empty">В этой категории пока нет событий.</p>';
      return;
    }

    var nearest = nextEvent();

    list.innerHTML = events
      .map(function (entry) {
        var event = entry.event;
        var status = entry.status;
        var date = parseIsoDate(event.date);
        var isNext = nearest && nearest.date === event.date && status.key === "upcoming";
        var day = date ? date.getDate() : "—";
        var month = date ? MONTHS_SHORT[date.getMonth()] : "";

        return (
          '<article class="event-item' + (isNext ? " is-next" : "") + '">' +
          '<div class="event-date"><span class="event-day">' + day + '</span><span class="event-month">' + month + "</span></div>" +
          '<div class="event-copy"><h4>' + event.title + "</h4><p>" + event.desc + '</p><span class="event-type">' + event.type + "</span></div>" +
          '<span class="event-status is-' + status.key + '">' + status.label + "</span>" +
          "</article>"
        );
      })
      .join("");
  }

  /* ---------- Рендер: главная ---------- */

  function renderHome() {
    var today = new Date();
    var moon = moonInfo(today);
    var percent = Math.round(moon.illumination * 100);

    var phaseNode = document.getElementById("homeMoonPhase");
    var illumNode = document.getElementById("homeMoonIllum");
    var homeCanvas = document.getElementById("homeMoonCanvas");
    if (phaseNode) phaseNode.textContent = moon.name;
    if (illumNode) illumNode.textContent = "Освещённость " + percent + "%";
    drawMoon(homeCanvas, moon.phase);

    var city = getCity("moscow");
    var times = sunTimes(today, city.lat, city.lon);
    var dayNode = document.getElementById("homeDayLength");
    var timesNode = document.getElementById("homeSunTimes");
    if (dayNode) dayNode.textContent = formatDuration(times.dayMinutes);
    if (timesNode) {
      if (times.polar === "night") {
        timesNode.textContent = "Полярная ночь · Солнце не восходит";
      } else if (times.polar === "day") {
        timesNode.textContent = "Полярный день · Солнце не заходит";
      } else {
        timesNode.textContent =
          "Восход " + formatCityTime(times.sunrise, city.tz) +
          " · Закат " + formatCityTime(times.sunset, city.tz) +
          " · Москва";
      }
    }

    var event = nextEvent();
    var titleNode = document.getElementById("homeEventTitle");
    var dateNode = document.getElementById("homeEventDate");
    if (event && titleNode && dateNode) {
      var status = eventStatus(event);
      var date = parseIsoDate(event.date);
      titleNode.textContent = event.title;
      dateNode.textContent =
        formatDateRu(date, false) + " · " + event.type + " · " + status.label;
    }
  }

  /* ---------- Инициализация ---------- */

  function announceObservation(id, title) {
    document.dispatchEvent(
      new CustomEvent("polaris:discover", {
        detail: { module: "observatory", id: id, title: title }
      })
    );
  }

  function init() {
    var select = document.getElementById("citySelect");
    if (select) {
      select.innerHTML = CITIES.map(function (city) {
        return '<option value="' + city.id + '">' + city.name + "</option>";
      }).join("");
      select.value = state.cityId;
      select.addEventListener("change", function () {
        state.cityId = select.value;
        renderSun();
        var city = getCity(state.cityId);
        announceObservation("city", city ? city.name : "Город наблюдения");
      });
    }

    var dateInput = document.getElementById("moonDate");
    if (dateInput) {
      dateInput.value = toInputValue(state.date);
      dateInput.addEventListener("change", function () {
        var parsed = parseIsoDate(dateInput.value);
        if (!parsed) return;
        state.date = parsed;
        renderMoon(parsed);
        announceObservation("moon-date", "Фаза Луны на выбранную дату");
      });
    }

    var todayButton = document.getElementById("moonToday");
    if (todayButton) {
      todayButton.addEventListener("click", function () {
        state.date = new Date();
        if (dateInput) dateInput.value = toInputValue(state.date);
        renderMoon(state.date);
        announceObservation("moon-date", "Фаза Луны на выбранную дату");
      });
    }

    var filters = document.getElementById("eventFilters");
    if (filters) {
      filters.addEventListener("click", function (event) {
        var button = event.target.closest("[data-event-filter]");
        if (!button) return;
        state.eventFilter = button.dataset.eventFilter;
        filters.querySelectorAll(".chip").forEach(function (chip) {
          chip.classList.toggle("is-active", chip === button);
        });
        renderEvents();
      });
    }

    renderMoon(state.date);
    renderSun();
    renderEvents();
  }

  window.Astronomy = {
    init: init,
    renderHome: renderHome,
    moonInfo: moonInfo,
    drawMoon: drawMoon,
    sunTimes: sunTimes,
    getCity: getCity,
    CITIES: CITIES,
    EVENTS: EVENTS
  };
})();
