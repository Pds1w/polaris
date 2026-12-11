/* ==========================================================================
   POLARIS — app.js
   Ядро приложения: навигация, фон, поиск, избранное, настройки.
   ========================================================================== */

(function () {
  "use strict";

  var $ = function (selector, root) {
    return (root || document).querySelector(selector);
  };

  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var STORAGE_KEYS = {
    favorites: "polaris:favorites",
    settings: "polaris:settings"
  };

  var DEFAULT_SETTINGS = {
    snow: true,
    background: true,
    reduceMotion: false,
    sound: true
  };

  var CATEGORY_LABELS = {
    galaxy: "Галактика",
    nebula: "Туманность",
    planet: "Планета",
    star: "Звезда"
  };

  var TYPE_LABELS = {
    planet: "Планета",
    star: "Звезда",
    constellation: "Созвездие",
    photo: "Фотография"
  };

  var TYPE_ICONS = {
    planet: "icon-planet",
    star: "icon-spark",
    constellation: "icon-telescope",
    photo: "icon-gallery"
  };

  var ROUTES = ["home", "sky", "solar", "observatory", "discover"];
  var PAGE_TITLES = {
    home: "POLARIS — зимняя астрономическая обсерватория",
    sky: "Карта звёздного неба — POLARIS",
    solar: "Солнечная система — POLARIS",
    observatory: "Астрономические наблюдения — POLARIS",
    discover: "Космическая галерея — POLARIS"
  };

  var favorites = loadFavorites();
  var settings = loadSettings();
  var currentRoute = "home";
  var lastFocused = null;
  var toastTimer = null;
  var effects = null;

  /* ---------- Хранилище ---------- */

  function readStorage(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* Приватный режим или переполнение — молча продолжаем. */
    }
  }

  function loadFavorites() {
    var data = readStorage(STORAGE_KEYS.favorites, []);
    if (!Array.isArray(data)) return [];
    return data.filter(function (item) {
      return item && item.type && item.id && item.title;
    });
  }

  function loadSettings() {
    var data = readStorage(STORAGE_KEYS.settings, {});
    var result = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (key) {
      result[key] = typeof data[key] === "boolean" ? data[key] : DEFAULT_SETTINGS[key];
    });
    return result;
  }

  /* ---------- Вспомогательные функции ---------- */

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function toast(message) {
    var node = $("#toast");
    if (!node) return;
    node.textContent = message;
    node.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      node.classList.remove("is-visible");
    }, 2400);
  }

  function capFirst(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  /* ---------- Избранное ---------- */

  function isFavorite(type, id) {
    return favorites.some(function (item) {
      return item.type === type && item.id === id;
    });
  }

  function toggleFavorite(type, id, title) {
    if (!type || !id) return;
    var index = -1;
    favorites.forEach(function (item, i) {
      if (item.type === type && item.id === id) index = i;
    });

    if (index >= 0) {
      favorites.splice(index, 1);
      toast("Удалено из избранного");
    } else {
      favorites.push({ type: type, id: id, title: title || "Без названия" });
      toast("Добавлено в избранное");
    }

    writeStorage(STORAGE_KEYS.favorites, favorites);
    syncFavoriteButtons();
    renderFavorites();
  }

  function syncFavoriteButtons() {
    $$("[data-fav-id]").forEach(function (button) {
      var active = isFavorite(button.dataset.favType, button.dataset.favId);
      button.classList.toggle("is-fav", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      var label = button.querySelector("span");
      if (label) {
        var text = label.textContent.trim();
        if (text === "В избранное" || text === "В избранном") {
          label.textContent = active ? "В избранном" : "В избранное";
        }
      }
    });

    var counter = $("#favCount");
    if (counter) {
      counter.textContent = String(favorites.length);
      counter.dataset.empty = favorites.length === 0 ? "true" : "false";
    }
  }

  function renderFavorites() {
    var list = $("#favoritesList");
    if (!list) return;

    if (!favorites.length) {
      list.innerHTML =
        '<div class="fav-empty">' +
        '<svg class="icon"><use href="#icon-heart"></use></svg>' +
        "<p>Пока пусто. Добавляйте планеты, звёзды и фотографии — они сохранятся в этом браузере.</p>" +
        "</div>";
      return;
    }

    list.innerHTML = favorites
      .map(function (item) {
        var icon = TYPE_ICONS[item.type] || "icon-spark";
        var label = TYPE_LABELS[item.type] || "Объект";
        return (
          '<div class="fav-item">' +
          '<button class="fav-open" type="button" data-open-fav="' + escapeHtml(item.type) + '" data-open-id="' + escapeHtml(item.id) + '">' +
          '<span class="fav-type"><svg class="icon"><use href="#' + icon + '"></use></svg></span>' +
          '<span class="fav-copy"><strong>' + escapeHtml(item.title) + "</strong><small>" + label + "</small></span>" +
          "</button>" +
          '<button class="fav-remove" type="button" data-remove-fav="' + escapeHtml(item.type) + '" data-remove-id="' + escapeHtml(item.id) + '" aria-label="Удалить из избранного">' +
          '<svg class="icon"><use href="#icon-close"></use></svg>' +
          "</button>" +
          "</div>"
        );
      })
      .join("");
  }

  function openFavorite(type, id) {
    closeOverlays();
    openObject(type, id);
  }

  function openObject(type, id) {
    if (type === "planet") {
      if (window.SolarSystem) window.SolarSystem.openPlanet(id);
      return;
    }

    if (type === "photo") {
      showRoute("discover");
      window.setTimeout(function () {
        if (window.Gallery) window.Gallery.open(id);
      }, 140);
      return;
    }

    if (type === "constellation" || type === "star") {
      if (currentRoute !== "sky") showRoute("sky");
      window.setTimeout(function () {
        if (window.SkyMap) window.SkyMap.focusById(type, id);
      }, 180);
    }
  }

  /* ---------- Роутер ---------- */

  function getRoute() {
    var hash = window.location.hash.replace("#", "");
    return ROUTES.indexOf(hash) >= 0 ? hash : "home";
  }

  function showRoute(route) {
    if (ROUTES.indexOf(route) < 0) route = "home";
    currentRoute = route;

    $$(".screen").forEach(function (screen) {
      screen.classList.toggle("is-active", screen.id === route);
    });

    $$("[data-route]").forEach(function (link) {
      link.classList.toggle("is-active", link.dataset.route === route);
    });

    document.title = PAGE_TITLES[route] || PAGE_TITLES.home;
    window.scrollTo(0, 0);
    closeMobileMenu();

    if (route === "sky" && window.SkyMap) {
      window.setTimeout(function () {
        window.SkyMap.resize();
      }, 80);
    }
  }

  function closeMobileMenu() {
    var nav = $("#mobileNav");
    var burger = $("#burger");
    if (nav) nav.classList.remove("is-open");
    if (burger) burger.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  /* ---------- Оверлеи ---------- */

  function openOverlay(element) {
    if (!element) return;
    lastFocused = document.activeElement;
    closeOverlays(true);
    element.classList.add("is-open");
    element.setAttribute("aria-hidden", "false");
    document.body.classList.add("locked");

    var focusTarget = element.querySelector("input, select, button:not([data-close])");
    window.setTimeout(function () {
      if (focusTarget) focusTarget.focus();
    }, 80);
  }

  function closeOverlays(keepFocus) {
    var open = $$(".overlay.is-open");
    open.forEach(function (overlay) {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
    });
    document.body.classList.remove("locked");
    if (!keepFocus && lastFocused && typeof lastFocused.focus === "function") {
      try { lastFocused.focus(); } catch (error) { /* ignore */ }
    }
  }

  /* ---------- Поиск ---------- */

  var searchIndex = [];

  function buildSearchIndex() {
    searchIndex = [];

    (window.PLANETS || []).forEach(function (planet) {
      searchIndex.push({
        type: "planet",
        id: planet.id,
        title: planet.name,
        subtitle: "Планета · " + planet.latin,
        icon: "icon-planet"
      });
    });

    (window.SKY_CONSTELLATIONS || []).forEach(function (constellation) {
      searchIndex.push({
        type: "constellation",
        id: constellation.id,
        title: constellation.name,
        subtitle: "Созвездие · " + constellation.latin,
        icon: "icon-telescope"
      });

      constellation.stars.forEach(function (star, index) {
        searchIndex.push({
          type: "star",
          id: constellation.id + ":" + index,
          title: star.name,
          subtitle: "Звезда · " + constellation.name,
          icon: "icon-spark"
        });
      });
    });

    (window.GALLERY || []).forEach(function (item) {
      searchIndex.push({
        type: "photo",
        id: item.id,
        title: item.title,
        subtitle: (CATEGORY_LABELS[item.category] || "Фото") + " · NASA",
        icon: "icon-gallery"
      });
    });
  }

  function renderSearchResults(query) {
    var container = $("#searchResults");
    if (!container) return;

    if (!query) {
      container.innerHTML =
        '<p class="search-empty">Начните вводить название — поиск идёт по планетам, созвездиям, звёздам и галерее.</p>';
      return;
    }

    var normalized = query.toLowerCase().replace(/ё/g, "е");
    var matches = searchIndex.filter(function (item) {
      var haystack = (item.title + " " + item.subtitle).toLowerCase().replace(/ё/g, "е");
      return haystack.indexOf(normalized) >= 0;
    });

    if (!matches.length) {
      container.innerHTML =
        '<p class="search-empty">Ничего не найдено. Попробуйте «Орион», «Сатурн» или «туманность».</p>';
      return;
    }

    var groups = [
      { type: "planet", label: "Планеты" },
      { type: "constellation", label: "Созвездия" },
      { type: "star", label: "Звёзды" },
      { type: "photo", label: "Галерея" }
    ];

    var html = "";
    var shown = 0;

    groups.forEach(function (group) {
      var items = matches.filter(function (item) {
        return item.type === group.type;
      });
      if (!items.length || shown >= 24) return;

      html += '<p class="search-group-label">' + group.label + "</p>";
      items.slice(0, 8).forEach(function (item) {
        if (shown >= 24) return;
        shown += 1;
        html +=
          '<button class="search-result" type="button" data-result-type="' + item.type + '" data-result-id="' + escapeHtml(item.id) + '">' +
          '<span class="search-result-icon"><svg class="icon"><use href="#' + item.icon + '"></use></svg></span>' +
          '<span class="search-result-copy"><strong>' + escapeHtml(item.title) + "</strong><span>" + escapeHtml(item.subtitle) + "</span></span>" +
          '<svg class="icon"><use href="#icon-arrow"></use></svg>' +
          "</button>";
      });
    });

    container.innerHTML = html;
  }

  /* ---------- Настройки ---------- */

  function applySettings() {
    document.body.classList.toggle("no-snow", !settings.snow);
    document.body.classList.toggle("no-bg-anim", !settings.background);
    document.body.classList.toggle("reduce-motion", settings.reduceMotion);

    $$("[data-setting]").forEach(function (input) {
      input.checked = !!settings[input.dataset.setting];
    });

    if (effects) {
      effects.apply(settings);
    }
  }

  function saveSettings() {
    writeStorage(STORAGE_KEYS.settings, settings);
    applySettings();
  }

  /* ---------- Живой фон: звёзды ---------- */

  function createStarfield() {
    var canvas = $("#starfield");
    if (!canvas) return { apply: function () {}, resize: function () {} };
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var stars = [];
    var width = 0;
    var height = 0;
    var raf = null;
    var lastFrame = 0;
    var active = true;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.max(70, Math.min(210, Math.round((width * height) / 9000)));
      stars = [];
      for (var i = 0; i < count; i += 1) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.3 + 0.3,
          base: Math.random() * 0.55 + 0.2,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.0012 + 0.0004
        });
      }
      draw(0);
    }

    function draw(time) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < stars.length; i += 1) {
        var star = stars[i];
        var alpha = star.base;
        if (active) {
          alpha = star.base + Math.sin(time * star.speed + star.phase) * 0.22;
        }
        alpha = Math.max(0.06, Math.min(0.95, alpha));
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(214, 240, 255, " + alpha.toFixed(3) + ")";
        ctx.fill();
      }
    }

    function loop(time) {
      raf = window.requestAnimationFrame(loop);
      if (!active || document.hidden) return;
      if (time - lastFrame < 40) return;
      lastFrame = time;
      draw(time);
    }

    function start() {
      if (raf) return;
      raf = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      ctx.clearRect(0, 0, width, height);
    }

    window.addEventListener("resize", resize);
    resize();
    start();

    return {
      resize: resize,
      apply: function (nextSettings) {
        active = nextSettings.background && !nextSettings.reduceMotion;
        if (!nextSettings.background) {
          stop();
        } else {
          start();
          if (!active) draw(0);
        }
      },
      pause: function () {
        active = false;
      },
      resume: function () {
        active = settings.background && !settings.reduceMotion;
      }
    };
  }

  /* ---------- Живой фон: снег ---------- */

  function createSnow() {
    var canvas = $("#snow");
    if (!canvas) return { apply: function () {} };
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    var flakes = [];
    var width = 0;
    var height = 0;
    var raf = null;
    var lastFrame = 0;
    var enabled = true;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.max(24, Math.min(95, Math.round(width / 15)));
      flakes = [];
      for (var i = 0; i < count; i += 1) {
        flakes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.8 + 0.6,
          speed: Math.random() * 0.55 + 0.25,
          sway: Math.random() * 0.5 + 0.15,
          phase: Math.random() * Math.PI * 2,
          alpha: Math.random() * 0.45 + 0.2
        });
      }
    }

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < flakes.length; i += 1) {
        var flake = flakes[i];
        var drift = Math.sin(time * 0.00055 + flake.phase) * flake.sway;
        ctx.beginPath();
        ctx.arc(flake.x + drift, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(230, 246, 255, " + flake.alpha.toFixed(2) + ")";
        ctx.fill();
      }
    }

    function update() {
      for (var i = 0; i < flakes.length; i += 1) {
        var flake = flakes[i];
        flake.y += flake.speed;
        flake.x += Math.sin(flake.phase) * 0.12;
        if (flake.y > height + 4) {
          flake.y = -4;
          flake.x = Math.random() * width;
        }
        if (flake.x < -4) flake.x = width + 4;
        if (flake.x > width + 4) flake.x = -4;
      }
    }

    function loop(time) {
      raf = window.requestAnimationFrame(loop);
      if (!enabled || document.hidden) return;
      if (time - lastFrame < 33) return;
      lastFrame = time;
      update();
      draw(time);
    }

    function start() {
      if (raf) return;
      raf = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      ctx.clearRect(0, 0, width, height);
    }

    window.addEventListener("resize", resize);
    resize();
    start();

    return {
      apply: function (nextSettings) {
        enabled = nextSettings.snow && !nextSettings.reduceMotion;
        if (enabled) {
          start();
        } else {
          stop();
        }
      },
      pause: function () {
        enabled = false;
      },
      resume: function () {
        enabled = settings.snow && !settings.reduceMotion;
        if (enabled) start();
      }
    };
  }

  /* ---------- Инициализация ---------- */

  function initHeader() {
    var burger = $("#burger");
    var nav = $("#mobileNav");

    if (burger && nav) {
      burger.addEventListener("click", function () {
        var open = !nav.classList.contains("is-open");
        nav.classList.toggle("is-open", open);
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.classList.toggle("menu-open", open);
      });
    }

    var header = $("#siteHeader");
    function onScroll() {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var backToTop = $("#backToTop");
    if (backToTop) {
      backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function initRouter() {
    var route = getRoute();
    if (!window.location.hash) {
      try {
        window.history.replaceState(null, "", "#" + route);
      } catch (error) {
        /* file:// в некоторых браузерах запрещает replaceState — не критично */
      }
    }
    showRoute(route);
    window.addEventListener("hashchange", function () {
      showRoute(getRoute());
    });
  }

  function initOverlays() {
    var searchOverlay = $("#searchOverlay");
    var favoritesOverlay = $("#favoritesOverlay");
    var settingsOverlay = $("#settingsOverlay");

    var openSearch = $("#openSearch");
    if (openSearch) {
      openSearch.addEventListener("click", function () {
        buildSearchIndex();
        openOverlay(searchOverlay);
        var input = $("#searchInput");
        if (input) {
          input.value = "";
          renderSearchResults("");
        }
      });
    }

    var openFavorites = $("#openFavorites");
    if (openFavorites) {
      openFavorites.addEventListener("click", function () {
        renderFavorites();
        openOverlay(favoritesOverlay);
      });
    }

    var openSettings = $("#openSettings");
    if (openSettings) {
      openSettings.addEventListener("click", function () {
        openOverlay(settingsOverlay);
      });
    }

    document.addEventListener("click", function (event) {
      var closeButton = event.target.closest("[data-close]");
      if (closeButton) {
        event.preventDefault();
        closeOverlays();
      }

      var favButton = event.target.closest("[data-fav-id]");
      if (favButton) {
        event.preventDefault();
        toggleFavorite(favButton.dataset.favType, favButton.dataset.favId, favButton.dataset.favTitle);
      }

      var removeButton = event.target.closest("[data-remove-fav]");
      if (removeButton) {
        event.preventDefault();
        toggleFavorite(removeButton.dataset.removeFav, removeButton.dataset.removeId, "");
      }

      var openFavButton = event.target.closest("[data-open-fav]");
      if (openFavButton) {
        event.preventDefault();
        openFavorite(openFavButton.dataset.openFav, openFavButton.dataset.openId);
      }

      var resultButton = event.target.closest("[data-result-type]");
      if (resultButton) {
        event.preventDefault();
        var type = resultButton.dataset.resultType;
        var id = resultButton.dataset.resultId;
        closeOverlays();
        openObject(type, id);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeOverlays();
        closeMobileMenu();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (searchOverlay && !searchOverlay.classList.contains("is-open")) {
          openSearch.click();
        } else {
          closeOverlays();
        }
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (!effects) return;
      if (document.hidden) {
        effects.pause();
      } else {
        effects.resume();
      }
    });
  }

  function initSearch() {
    var input = $("#searchInput");
    var container = $("#searchResults");
    if (!input || !container) return;

    input.addEventListener("input", function () {
      renderSearchResults(input.value.trim());
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        var first = container.querySelector("[data-result-type]");
        if (first) {
          event.preventDefault();
          first.click();
        }
      }
    });

    buildSearchIndex();
  }

  function initFavoritesPanel() {
    renderFavorites();
    syncFavoriteButtons();

    var clearButton = $("#clearFavorites");
    if (clearButton) {
      clearButton.addEventListener("click", function () {
        if (!favorites.length) return;
        if (window.confirm("Очистить всё избранное? Это действие нельзя отменить.")) {
          favorites = [];
          writeStorage(STORAGE_KEYS.favorites, favorites);
          syncFavoriteButtons();
          renderFavorites();
          toast("Избранное очищено");
        }
      });
    }
  }

  function initSettings() {
    $$("[data-setting]").forEach(function (input) {
      input.addEventListener("change", function () {
        settings[input.dataset.setting] = input.checked;
        saveSettings();
      });
    });

    var reset = $("#resetSettings");
    if (reset) {
      reset.addEventListener("click", function () {
        settings = Object.assign({}, DEFAULT_SETTINGS);
        saveSettings();
        toast("Настройки сброшены");
      });
    }

    applySettings();
  }

  function initHomeClock() {
    var timeNode = $("#homeTime");
    var dateNode = $("#homeDate");
    if (!timeNode || !dateNode) return;

    var timeFormat = new Intl.DateTimeFormat("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    var dateFormat = new Intl.DateTimeFormat("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

    function update() {
      var now = new Date();
      timeNode.textContent = timeFormat.format(now);
      dateNode.textContent = capFirst(dateFormat.format(now));
    }

    update();
    window.setInterval(update, 1000);
  }

  function initEffects() {
    var stars = createStarfield();
    var snow = createSnow();

    effects = {
      apply: function (nextSettings) {
        stars.apply(nextSettings);
        snow.apply(nextSettings);
      },
      pause: function () {
        stars.pause();
        snow.pause();
      },
      resume: function () {
        stars.apply(settings);
        snow.apply(settings);
      }
    };

    effects.apply(settings);
  }

  function initModules() {
    if (window.Astronomy) window.Astronomy.init();
    if (window.SkyMap) window.SkyMap.init();
    if (window.SolarSystem) window.SolarSystem.init();
    if (window.Gallery) window.Gallery.init();
    if (window.Astronomy) window.Astronomy.renderHome();

    syncFavoriteButtons();
    buildSearchIndex();
  }

  function init() {
    initHeader();
    initEffects();
    initSettings();
    initRouter();
    initOverlays();
    initSearch();
    initFavoritesPanel();
    initHomeClock();
    initModules();

    // Небольшая страховка: обновляем избранное при возврате на вкладку.
    window.addEventListener("focus", syncFavoriteButtons);
  }

  window.Polaris = {
    $: $,
    $$: $$,
    escapeHtml: escapeHtml,
    toast: toast,
    openOverlay: openOverlay,
    closeOverlays: closeOverlays,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    syncFavoriteButtons: syncFavoriteButtons,
    openObject: openObject,
    showRoute: showRoute,
    getSettings: function () {
      return Object.assign({}, settings);
    },
    categoryLabel: function (category) {
      return CATEGORY_LABELS[category] || "Космос";
    },
    typeLabel: function (type) {
      return TYPE_LABELS[type] || "Объект";
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
