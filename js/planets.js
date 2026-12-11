/* ==========================================================================
   POLARIS — planets.js
   Интерактивная модель Солнечной системы.
   Размеры и расстояния условны — ради наглядности сохранён порядок планет.
   ========================================================================== */

(function () {
  "use strict";

  var PLANETS = [
    {
      id: "mercury",
      name: "Меркурий",
      latin: "Mercury",
      image: "assets/planets/mercury.svg",
      color: "#b9b3aa",
      size: "2%",
      orbit: 20,
      speed: 16,
      start: 24,
      diameter: "4 879 км",
      distance: "57,9 млн км (0,39 а.е.)",
      day: "58,6 земных суток",
      year: "88 земных суток",
      desc:
        "Самая близкая к Солнцу и самая маленькая планета Солнечной системы. У Меркурия почти нет атмосферы, поэтому перепады температур здесь одни из самых сильных в Солнечной системе.",
      facts: [
        "День на Меркурии длится дольше, чем его год: сутки — 58,6 земных суток, год — 88.",
        "Температура на дневной стороне поднимается до +430 °C, а ночью падает до −180 °C.",
        "На поверхности Меркурия много кратеров — планета похожа на Луну."
      ]
    },
    {
      id: "venus",
      name: "Венера",
      latin: "Venus",
      image: "assets/planets/venus.svg",
      color: "#e8c578",
      size: "2.7%",
      orbit: 30,
      speed: 24,
      start: 138,
      diameter: "12 104 км",
      distance: "108,2 млн км (0,72 а.е.)",
      day: "243 земных суток",
      year: "224,7 земных суток",
      desc:
        "Вторая планета от Солнца и самая горячая в Солнечной системе. Плотная атмосфера из углекислого газа создаёт мощный парниковый эффект, а облака скрывают поверхность.",
      facts: [
        "Средняя температура на Венере около +465 °C — горячее, чем на Меркурии.",
        "Венера вращается в обратную сторону: Солнце здесь восходит на западе.",
        "Давление у поверхности примерно в 92 раза больше земного."
      ]
    },
    {
      id: "earth",
      name: "Земля",
      latin: "Earth",
      image: "assets/planets/earth.svg",
      color: "#4ea8de",
      size: "2.9%",
      orbit: 40,
      speed: 32,
      start: 248,
      diameter: "12 742 км",
      distance: "149,6 млн км (1,00 а.е.)",
      day: "23 ч 56 мин",
      year: "365,25 суток",
      desc:
        "Наш дом — единственная известная планета с жизнью. Около 71% поверхности покрыто водой, а атмосфера и магнитное поле защищают живое от солнечной радиации.",
      facts: [
        "Земля — единственное известное место во Вселенной, где существует жизнь.",
        "Магнитное поле планеты отклоняет заряженные частицы Солнца и создаёт полярные сияния.",
        "Луна стабилизирует наклон земной оси и делает климат более предсказуемым."
      ]
    },
    {
      id: "mars",
      name: "Марс",
      latin: "Mars",
      image: "assets/planets/mars.svg",
      color: "#d66a3e",
      size: "2.3%",
      orbit: 49,
      speed: 40,
      start: 304,
      diameter: "6 779 км",
      distance: "227,9 млн км (1,52 а.е.)",
      day: "24 ч 37 мин",
      year: "687 земных суток",
      desc:
        "Красная планета, названная в честь бога войны. Тонкая атмосфера и холодный климат, но следы древних рек и озёр делают Марс главным кандидатом для будущих экспедиций.",
      facts: [
        "Здесь находится Олимп — самый высокий вулкан Солнечной системы высотой около 21 км.",
        "У Марса два спутника: Фобос и Деймос.",
        "Полярные шапки Марса состоят из водяного льда и замёрзшего углекислого газа."
      ]
    },
    {
      id: "jupiter",
      name: "Юпитер",
      latin: "Jupiter",
      image: "assets/planets/jupiter.svg",
      color: "#d3a878",
      size: "5.8%",
      orbit: 61,
      speed: 54,
      start: 68,
      diameter: "139 820 км",
      distance: "778,5 млн км (5,20 а.е.)",
      day: "9 ч 56 мин",
      year: "11,9 земных лет",
      desc:
        "Крупнейшая планета Солнечной системы — газовый гигант с мощной атмосферой и знаменитым Большим Красным Пятном. Юпитер влияет на движение астероидов и комет.",
      facts: [
        "Большое Красное Пятно — гигантский шторм, наблюдаемый более 350 лет.",
        "Юпитер имеет более 90 известных спутников, включая Европу с подлёдным океаном.",
        "Магнитное поле Юпитера в тысячи раз сильнее земного."
      ]
    },
    {
      id: "saturn",
      name: "Сатурн",
      latin: "Saturn",
      image: "assets/planets/saturn.svg",
      color: "#e3c58b",
      size: "5.1%",
      orbit: 72,
      speed: 66,
      start: 186,
      diameter: "116 460 км",
      distance: "1,43 млрд км (9,58 а.е.)",
      day: "10 ч 42 мин",
      year: "29,5 земных лет",
      desc:
        "Планета, которую невозможно перепутать: её окружают яркие кольца из льда и камня. Сатурн — газовый гигант с плотностью меньше плотности воды.",
      facts: [
        "Кольца Сатурна состоят из миллиардов частиц льда и пыли, от песчинок до целых глыб.",
        "Средняя плотность Сатурна меньше, чем у воды: в гигантском океане он бы плавал.",
        "Крупнейший спутник Титан имеет плотную атмосферу и озёра из жидкого метана."
      ]
    },
    {
      id: "uranus",
      name: "Уран",
      latin: "Uranus",
      image: "assets/planets/uranus.svg",
      color: "#8fdfe9",
      size: "3.8%",
      orbit: 83,
      speed: 78,
      start: 330,
      diameter: "50 724 км",
      distance: "2,87 млрд км (19,2 а.е.)",
      day: "17 ч 14 мин",
      year: "84 земных года",
      desc:
        "Ледяной гигант, который вращается «лёжа на боку»: его ось наклонена почти на 98 градусов. Из-за этого времена года на Уране длятся десятилетиями.",
      facts: [
        "Уран вращается вокруг Солнца, лежа на боку — вероятно, после древнего столкновения.",
        "Это самая холодная атмосфера в Солнечной системе: около −224 °C.",
        "У Урана есть тонкие кольца и более 25 известных спутников."
      ]
    },
    {
      id: "neptune",
      name: "Нептун",
      latin: "Neptune",
      image: "assets/planets/neptune.svg",
      color: "#3f6fd8",
      size: "3.6%",
      orbit: 94,
      speed: 90,
      start: 218,
      diameter: "49 244 км",
      distance: "4,50 млрд км (30,1 а.е.)",
      day: "16 ч 6 мин",
      year: "165 земных лет",
      desc:
        "Самая дальняя планета Солнечной системы. Нептун открыли с помощью математических расчётов, а не наблюдений: его положение предсказали по возмущениям орбиты Урана.",
      facts: [
        "Ветры на Нептуне разгоняются до 2 100 км/ч — самые быстрые в Солнечной системе.",
        "Нептун был открыт в 1846 году по расчётам астрономов.",
        "Спутник Тритон движется в обратную сторону и, вероятно, был захвачен планетой."
      ]
    }
  ];

  var paused = false;
  var planetById = {};

  PLANETS.forEach(function (planet) {
    planetById[planet.id] = planet;
  });

  function buildStage() {
    var system = document.getElementById("solarSystem");
    if (!system) return;

    var html = '<div class="sun" aria-hidden="true"></div>';

    PLANETS.forEach(function (planet) {
      html +=
        '<div class="orbit" style="--orbit:' + planet.orbit + '%">' +
        '<div class="rotor" style="--speed:' + planet.speed + 's; --start:' + planet.start + 'deg; --start-reverse:' + (0 - planet.start) + 'deg">' +
        '<button class="planet" type="button" data-planet="' + planet.id + '" aria-label="Открыть карточку планеты ' + planet.name + '" style="--planet-size:max(10px, ' + planet.size + ')">' +
        '<span class="planet-sphere" style="background-image:url(\'' + planet.image + '\')"></span>' +
        '<span class="planet-name">' + planet.name + "</span>" +
        "</button>" +
        "</div>" +
        "</div>";
    });

    system.innerHTML = html;

    var chips = document.getElementById("planetChips");
    if (chips) {
      chips.innerHTML = PLANETS.map(function (planet) {
        return (
          '<button class="planet-chip" type="button" data-planet="' + planet.id + '" style="--dot:' + planet.color + '">' +
          "<i></i>" + planet.name +
          "</button>"
        );
      }).join("");
    }
  }

  function openPlanet(id) {
    var planet = planetById[id];
    if (!planet) return;

    document.dispatchEvent(
      new CustomEvent("polaris:discover", {
        detail: { module: "solar", id: planet.id, title: planet.name }
      })
    );

    var overlay = document.getElementById("planetOverlay");
    var image = document.getElementById("planetModalImg");
    var badge = document.getElementById("planetModalBadge");
    var title = document.getElementById("planetModalTitle");
    var desc = document.getElementById("planetModalDesc");
    var stats = document.getElementById("planetModalStats");
    var facts = document.getElementById("planetModalFacts");
    var fav = document.getElementById("planetModalFav");

    if (image) {
      image.src = planet.image;
      image.alt = "Иллюстрация планеты " + planet.name;
    }
    if (badge) badge.textContent = "Планета · " + planet.latin;
    if (title) title.textContent = planet.name;
    if (desc) desc.textContent = planet.desc;

    if (stats) {
      stats.innerHTML =
        "<div><dt>Диаметр</dt><dd>" + planet.diameter + "</dd></div>" +
        "<div><dt>Расстояние от Солнца</dt><dd>" + planet.distance + "</dd></div>" +
        "<div><dt>Продолжительность суток</dt><dd>" + planet.day + "</dd></div>" +
        "<div><dt>Орбитальный период</dt><dd>" + planet.year + "</dd></div>";
    }

    if (facts) {
      facts.innerHTML = planet.facts
        .map(function (fact) {
          return "<li>" + fact + "</li>";
        })
        .join("");
    }

    if (fav) {
      fav.dataset.favType = "planet";
      fav.dataset.favId = planet.id;
      fav.dataset.favTitle = planet.name;
    }

    if (window.Polaris) {
      window.Polaris.openOverlay(overlay);
      window.Polaris.syncFavoriteButtons();
    } else {
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
    }
  }

  function togglePause() {
    paused = !paused;
    var system = document.getElementById("solarSystem");
    var button = document.getElementById("solarPause");
    if (system) system.classList.toggle("is-paused", paused);
    if (button) {
      button.setAttribute("aria-pressed", paused ? "true" : "false");
      button.innerHTML =
        '<svg class="icon"><use href="#icon-' + (paused ? "play" : "pause") + '"></use></svg>' +
        (paused ? "Продолжить" : "Пауза");
    }
  }

  function init() {
    buildStage();

    var stage = document.getElementById("solarStage");
    if (stage) {
      stage.addEventListener("click", function (event) {
        var planetButton = event.target.closest("[data-planet]");
        if (planetButton) {
          openPlanet(planetButton.dataset.planet);
        }
      });
    }

    var chips = document.getElementById("planetChips");
    if (chips) {
      chips.addEventListener("click", function (event) {
        var chip = event.target.closest("[data-planet]");
        if (chip) openPlanet(chip.dataset.planet);
      });
    }

    var pauseButton = document.getElementById("solarPause");
    if (pauseButton) {
      pauseButton.addEventListener("click", togglePause);
    }
  }

  window.PLANETS = PLANETS;

  window.SolarSystem = {
    init: init,
    openPlanet: openPlanet
  };
})();
