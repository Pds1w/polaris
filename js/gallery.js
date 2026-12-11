/* ==========================================================================
   POLARIS — gallery.js
   Космическая галерея на локальных снимках NASA (работает офлайн).
   ========================================================================== */

(function () {
  "use strict";

  var CATEGORY_LABELS = {
    galaxy: "Галактика",
    nebula: "Туманность",
    planet: "Планета",
    star: "Звезда"
  };

  var GALLERY = [
    {
      id: "andromeda",
      title: "Галактика Андромеды (M31)",
      category: "galaxy",
      image: "assets/images/galaxy-andromeda.jpg",
      desc: "Ближайшая к Млечному Пути крупная спиральная галактика. На тёмном небе её видно даже невооружённым глазом.",
      details: "Расстояние — около 2,5 млн световых лет, диаметр — более 200 тыс. световых лет. Через несколько миллиардов лет Андромеда может слиться с нашей Галактикой.",
      credit: "NASA / JPL-Caltech",
      nasaId: "PIA04921"
    },
    {
      id: "whirlpool",
      title: "Галактика Водоворот (M51)",
      category: "galaxy",
      image: "assets/images/galaxy-whirlpool.jpg",
      desc: "Спиральная галактика в созвездии Гончих Псов, рукава которой искажены притяжением соседки.",
      details: "Взаимодействие с небольшой галактикой NGC 5195 запустило волну звездообразования. Снимок Hubble показывает облака газа, пыль и молодые звёздные скопления.",
      credit: "NASA / ESA / Hubble",
      nasaId: "GSFC_20171208_Archive_e001925"
    },
    {
      id: "sombrero",
      title: "Галактика Сомбреро (M104)",
      category: "galaxy",
      image: "assets/images/galaxy-sombrero.jpg",
      desc: "Спиральная галактика, которую мы видим почти с ребра. Тёмная полоса пыли делает её похожей на шляпу.",
      details: "В центре Сомбреро находится сверхмассивная чёрная дыра массой около миллиарда солнечных. Галактика удалена от нас примерно на 30 млн световых лет.",
      credit: "NASA / ESA / Hubble",
      nasaId: "PIA15226"
    },
    {
      id: "milkyway",
      title: "Центр Млечного Пути",
      category: "galaxy",
      image: "assets/images/galaxy-milkyway.jpg",
      desc: "Инфракрасный снимок центра нашей Галактики — области звёздных яслей и сверхмассивной чёрной дыры.",
      details: "Инфракрасный телескоп Spitzer смог заглянуть сквозь пыль и показать активное звездообразование. Центр Млечного Пути находится в 26 тыс. световых лет от Земли.",
      credit: "NASA / JPL-Caltech",
      nasaId: "PIA03653"
    },
    {
      id: "orion-nebula",
      title: "Туманность Ориона (M42)",
      category: "nebula",
      image: "assets/images/nebula-orion.jpg",
      desc: "Ближайшая к Земле крупная область звездообразования: молодые звёзды подсвечивают облака газа и пыли.",
      details: "Туманность находится на расстоянии около 1 340 световых лет и видна невооружённым глазом как размытая звёздочка в мече Ориона. Это настоящая «фабрика» новых звёзд.",
      credit: "NASA / JPL-Caltech",
      nasaId: "PIA01322"
    },
    {
      id: "crab-nebula",
      title: "Крабовидная туманность (M1)",
      category: "nebula",
      image: "assets/images/nebula-crab.jpg",
      desc: "Остаток взрыва сверхновой в созвездии Тельца. Вспышку зафиксировали китайские астрономы в 1054 году.",
      details: "В центре туманности находится пульсар — нейтронная звезда, вращающаяся около 30 раз в секунду. Туманность удалена от нас примерно на 6 500 световых лет.",
      credit: "NASA / ESA / Hubble",
      nasaId: "PIA03606"
    },
    {
      id: "pillars",
      title: "Столпы Творения",
      category: "nebula",
      image: "assets/images/nebula-pillars.jpg",
      desc: "Газопылевые столбы в туманности Орла, где прямо сейчас рождаются новые звёзды.",
      details: "Снимок Hubble 2014 года показывает столбы высотой в несколько световых лет. Ультрафиолетовое излучение молодых звёзд постепенно разрушает их.",
      credit: "NASA / ESA / Hubble",
      nasaId: "GSFC_20171208_Archive_e000842"
    },
    {
      id: "carina",
      title: "Космические утёсы в Киле",
      category: "nebula",
      image: "assets/images/nebula-carina.jpg",
      desc: "Край гигантской туманности Киля — область, где формируются массивные звёзды.",
      details: "Снимок космического телескопа James Webb сделан в инфракрасном диапазоне. Он показывает «пузыри» и волны газа, которые создают молодые звёзды.",
      credit: "NASA / ESA / CSA / STScI",
      nasaId: "carina_nebula"
    },
    {
      id: "saturn-photo",
      title: "Сатурн и его кольца",
      category: "planet",
      image: "assets/images/planet-saturn.jpg",
      desc: "Газовый гигант с кольцами из льда и камня. Снимок аппарата Cassini, работавшего у Сатурна 13 лет.",
      details: "Кольца Сатурна состоят из миллиардов частиц размером от песчинки до целых глыб. Миссия Cassini завершилась в 2017 году управляемым входом в атмосферу планеты.",
      credit: "NASA / JPL-Caltech / SSI",
      nasaId: "PIA05983"
    },
    {
      id: "mars-photo",
      title: "Марс крупным планом",
      category: "planet",
      image: "assets/images/planet-mars.jpg",
      desc: "Красная планета в противостоянии: хорошо видны полярная шапка и тёмные области поверхности.",
      details: "Снимок Hubble позволяет различить облака и пылевые бури. Марс — главный кандидат для поиска следов древней жизни и будущих пилотируемых экспедиций.",
      credit: "NASA / ESA / Hubble",
      nasaId: "PIA01253"
    },
    {
      id: "earth-photo",
      title: "Земля — «Голубой мрамор»",
      category: "planet",
      image: "assets/images/planet-earth.jpg",
      desc: "Составное изображение нашей планеты, собранное из снимков спутников NASA.",
      details: "Большая часть поверхности Земли покрыта водой — около 71%. Атмосфера и магнитное поле защищают живое от солнечной радиации.",
      credit: "NASA",
      nasaId: "GSFC_20171208_Archive_e001386"
    },
    {
      id: "jupiter-photo",
      title: "Юпитер и Большое Красное Пятно",
      category: "planet",
      image: "assets/images/planet-jupiter.jpg",
      desc: "Крупнейшая планета Солнечной системы в объективе телескопа Hubble.",
      details: "Большое Красное Пятно — гигантский шторм, который наблюдают более 350 лет. Юпитер имеет десятки спутников, включая Европу с подлёдным океаном.",
      credit: "NASA / ESA / Hubble",
      nasaId: "PIA01594"
    },
    {
      id: "sun-photo",
      title: "Солнце в ультрафиолете",
      category: "star",
      image: "assets/images/star-sun.jpg",
      desc: "Наше Солнце на снимке Solar Dynamics Observatory. Тёмные области — корональные дыры.",
      details: "Солнце — звезда возрастом около 4,6 млрд лет. Каждую секунду оно превращает миллионы тонн водорода в гелий, выделяя энергию, которая поддерживает жизнь на Земле.",
      credit: "NASA / SDO",
      nasaId: "PIA26681"
    },
    {
      id: "pleiades-photo",
      title: "Плеяды — Семь сестёр",
      category: "star",
      image: "assets/images/star-pleiades.jpg",
      desc: "Молодое рассеянное скопление в Тельце: горячие звёзды подсвечивают окружающую пыль.",
      details: "Плеяды находятся примерно в 440 световых годах от Земли. Возраст скопления — около 100 млн лет, поэтому яркие голубые звёзды ещё не успели покинуть его.",
      credit: "NASA / JPL-Caltech",
      nasaId: "PIA13121"
    },
    {
      id: "westerlund-photo",
      title: "Скопление Вестерлунд 2",
      category: "star",
      image: "assets/images/star-westerlund.jpg",
      desc: "Молодое звёздное скопление в туманности RCW 49. Снимок Hubble к 25-летию телескопа.",
      details: "Скопление содержит более 3 000 молодых звёзд. Это одна из самых активных областей звездообразования в нашей Галактике.",
      credit: "NASA / ESA / Hubble",
      nasaId: "GSFC_20171208_Archive_e000743"
    }
  ];

  var state = { filter: "all" };

  function renderGallery() {
    var grid = document.getElementById("galleryGrid");
    var count = document.getElementById("galleryCount");
    if (!grid) return;

    var items = GALLERY.filter(function (item) {
      return state.filter === "all" || item.category === state.filter;
    });

    if (count) {
      count.textContent = "Показано: " + items.length + " из " + GALLERY.length + " снимков";
    }

    if (!items.length) {
      grid.innerHTML = '<p class="gallery-empty">В этой категории пока нет снимков.</p>';
      return;
    }

    grid.innerHTML = items
      .map(function (item) {
        return (
          '<article class="gallery-card">' +
          '<button class="gallery-open" type="button" data-photo="' + item.id + '" aria-label="Открыть снимок: ' + item.title + '">' +
          '<span class="gallery-media">' +
          '<img src="' + item.image + '" alt="' + item.title + '" loading="lazy">' +
          '<span class="gallery-badge">' + CATEGORY_LABELS[item.category] + "</span>" +
          "</span>" +
          '<span class="gallery-copy">' +
          '<span class="gallery-title">' + item.title + "</span>" +
          '<span class="gallery-desc">' + item.desc + "</span>" +
          "</span>" +
          "</button>" +
          '<button class="fav-btn" type="button" data-fav-type="photo" data-fav-id="' + item.id + '" data-fav-title="' + item.title + '" aria-label="Добавить в избранное">' +
          '<svg class="icon"><use href="#icon-heart"></use></svg>' +
          "</button>" +
          "</article>"
        );
      })
      .join("");

    if (window.Polaris) {
      window.Polaris.syncFavoriteButtons();
    }

    // Резервный вид, если изображение не загрузилось.
    grid.querySelectorAll(".gallery-media img").forEach(function (image) {
      image.addEventListener("error", function () {
        image.style.display = "none";
        var media = image.closest(".gallery-media");
        if (media) {
          media.classList.add("is-broken");
          media.dataset.fallback = "POLARIS · NASA";
        }
      });
    });
  }

  function openPhoto(id) {
    var item = GALLERY.filter(function (entry) {
      return entry.id === id;
    })[0];
    if (!item) return;

    document.dispatchEvent(
      new CustomEvent("polaris:discover", {
        detail: { module: "gallery", id: item.id, title: item.title }
      })
    );

    var overlay = document.getElementById("lightboxOverlay");
    var image = document.getElementById("lightboxImg");
    var badge = document.getElementById("lightboxBadge");
    var title = document.getElementById("lightboxTitle");
    var desc = document.getElementById("lightboxDesc");
    var extra = document.getElementById("lightboxExtra");
    var credit = document.getElementById("lightboxCredit");
    var source = document.getElementById("lightboxSource");
    var fav = document.getElementById("lightboxFav");

    if (image) {
      image.src = item.image;
      image.alt = item.title;
    }
    if (badge) badge.textContent = CATEGORY_LABELS[item.category];
    if (title) title.textContent = item.title;
    if (desc) desc.textContent = item.desc;
    if (extra) extra.textContent = item.details;
    if (credit) {
      credit.textContent =
        "Фото: " + item.credit + ". Материал распространяется NASA для свободного использования.";
    }
    if (source) {
      source.href = "https://images.nasa.gov/details/" + encodeURIComponent(item.nasaId);
    }
    if (fav) {
      fav.dataset.favType = "photo";
      fav.dataset.favId = item.id;
      fav.dataset.favTitle = item.title;
    }

    if (window.Polaris) {
      window.Polaris.openOverlay(overlay);
      window.Polaris.syncFavoriteButtons();
    }
  }

  function init() {
    var filters = document.getElementById("galleryFilters");
    if (filters) {
      filters.addEventListener("click", function (event) {
        var chip = event.target.closest("[data-filter]");
        if (!chip) return;
        state.filter = chip.dataset.filter;
        filters.querySelectorAll(".chip").forEach(function (button) {
          button.classList.toggle("is-active", button === chip);
        });
        renderGallery();
      });
    }

    var grid = document.getElementById("galleryGrid");
    if (grid) {
      grid.addEventListener("click", function (event) {
        var open = event.target.closest("[data-photo]");
        if (open) openPhoto(open.dataset.photo);
      });
    }

    renderGallery();
  }

  window.GALLERY = GALLERY;
  window.GALLERY_CATEGORIES = CATEGORY_LABELS;

  window.Gallery = {
    init: init,
    open: openPhoto,
    label: function (category) {
      return CATEGORY_LABELS[category] || "Космос";
    }
  };
})();
