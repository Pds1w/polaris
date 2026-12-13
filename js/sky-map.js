/* ==========================================================================
   POLARIS — sky-map.js
   Интерактивная карта звёздного неба на Canvas 2D.
   Данные созвездий и звёзд подготовлены для проекта (положения условные).
   TODO: заменить условную сетку на экваториальные координаты из каталога.
   ========================================================================== */

(function () {
  "use strict";

  var WORLD_WIDTH = 2400;
  var WORLD_HEIGHT = 1600;

  var CONSTELLATIONS = [
    {
      id: "orion",
      name: "Орион",
      latin: "Orion",
      label: { x: 640, y: 1130 },
      desc:
        "Одно из самых узнаваемых созвездий зимнего неба. Три звезды пояса выстроены в линию, а по углам сияют красноватая Бетельгейзе и голубой Ригель.",
      facts: [
        "Бетельгейзе — красный сверхгигант, её диаметр в сотни раз больше солнечного.",
        "Линия пояса Ориона указывает на Сириус и Альдебаран.",
        "В созвездии находится Большая туманность Ориона (M42) — «звёздные ясли» в 1 340 световых годах."
      ],
      stars: [
        { name: "Бетельгейзе", x: 720, y: 1080, mag: 0.5, about: "Красный сверхгигант примерно в 700 раз больше Солнца. Одна из крупнейших известных звёзд: в будущем она может вспыхнуть как сверхновая." },
        { name: "Беллатрикс", x: 860, y: 1100, mag: 1.6, about: "Голубой гигант, третья по яркости звезда Ориона. Находится примерно в 250 световых годах от Земли." },
        { name: "Минтака", x: 830, y: 1200, mag: 2.2 },
        { name: "Альнилам", x: 790, y: 1210, mag: 1.7 },
        { name: "Альнитак", x: 750, y: 1220, mag: 1.8 },
        { name: "Ригель", x: 880, y: 1320, mag: 0.1, about: "Голубой сверхгигант, седьмая по яркости звезда ночного неба. Свет от неё идёт к нам около 860 лет." },
        { name: "Саиф", x: 760, y: 1310, mag: 2.1 }
      ],
      lines: [[0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 6], [2, 5]]
    },
    {
      id: "ursa-major",
      name: "Большая Медведица",
      latin: "Ursa Major",
      label: { x: 420, y: 420 },
      desc:
        "Семь ярких звёзд образуют ковш — самый известный астеризм Северного полушария. Линия через две крайние звезды ковша указывает на Полярную звезду.",
      facts: [
        "Ковш — не всё созвездие, а лишь его самая заметная часть.",
        "Мицар и Алькор — знаменитая пара, различимая невооружённым глазом.",
        "Созвездие известно с древности и встречается в мифах разных народов."
      ],
      stars: [
        { name: "Дубхе", x: 230, y: 230, mag: 1.8 },
        { name: "Мерак", x: 260, y: 310, mag: 2.4 },
        { name: "Фекда", x: 350, y: 330, mag: 2.4 },
        { name: "Мегрец", x: 360, y: 250, mag: 3.3 },
        { name: "Алиот", x: 470, y: 220, mag: 1.8 },
        { name: "Мицар", x: 570, y: 190, mag: 2.2, about: "Звезда в Большой Медведице, рядом с которой виден Алькор. Популярный объект для проверки остроты зрения." },
        { name: "Алькаид", x: 670, y: 160, mag: 1.9 }
      ],
      lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]
    },
    {
      id: "ursa-minor",
      name: "Малая Медведица",
      latin: "Ursa Minor",
      label: { x: 1170, y: 420 },
      desc:
        "Небольшое созвездие вокруг Северного полюса мира. Полярная звезда почти не двигается на небе и помогает найти север.",
      facts: [
        "Полярная звезда — цефеида, её блеск периодически меняется.",
        "Высота Полярной над горизонтом примерно равна широте наблюдателя.",
        "Ковш Малой Медведицы меньше и тусклее ковша Большой."
      ],
      stars: [
        { name: "Полярная", x: 1230, y: 120, mag: 2.0, about: "Сверхгигант и цефеида, указывающая на север. Находится примерно в 430 световых годах от Земли." },
        { name: "Ильдун", x: 1280, y: 180, mag: 4.4 },
        { name: "Эпсилон Малой Медведицы", x: 1300, y: 240, mag: 4.2 },
        { name: "Дзета Малой Медведицы", x: 1270, y: 310, mag: 4.3 },
        { name: "Кохаб", x: 1200, y: 350, mag: 2.1, about: "Бета Малой Медведицы, один из двух «стражей полюса». Оранжевый гигант в 130 световых годах от нас." },
        { name: "Феркад", x: 1150, y: 300, mag: 3.0 },
        { name: "Этта Малой Медведицы", x: 1170, y: 230, mag: 5.0 }
      ],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]
    },
    {
      id: "cassiopeia",
      name: "Кассиопея",
      latin: "Cassiopeia",
      label: { x: 1900, y: 380 },
      desc:
        "Созвездие в форме буквы W, расположенное в Млечном Пути. Видно в Северном полушарии круглый год.",
      facts: [
        "Названо в честь мифической царицы Кассиопеи.",
        "Кассиопея A — один из самых мощных радиоисточников на небе.",
        "В созвездии находится множество рассеянных звёздных скоплений."
      ],
      stars: [
        { name: "Каф", x: 1750, y: 180, mag: 2.3 },
        { name: "Шедар", x: 1840, y: 270, mag: 2.2 },
        { name: "Гамма Кассиопеи", x: 1930, y: 190, mag: 2.2 },
        { name: "Рухбах", x: 2020, y: 280, mag: 2.7 },
        { name: "Сегин", x: 2100, y: 210, mag: 3.4 }
      ],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4]]
    },
    {
      id: "cepheus",
      name: "Цефей",
      latin: "Cepheus",
      label: { x: 2110, y: 650 },
      desc:
        "Древнее созвездие рядом с Кассиопеей, по форме напоминающее домик. Лежит в полосе Млечного Пути.",
      facts: [
        "Цефей — мифический царь Эфиопии, муж Кассиопеи.",
        "Альдерамин — самая яркая звезда созвездия.",
        "Дельта Цефея — прототип переменных звёзд-цефеид."
      ],
      stars: [
        { name: "Альдерамин", x: 2110, y: 440, mag: 2.5 },
        { name: "Альфирк", x: 2030, y: 470, mag: 3.2 },
        { name: "Эррай", x: 2050, y: 550, mag: 3.2 },
        { name: "Дзета Цефея", x: 2130, y: 560, mag: 3.4 },
        { name: "Йота Цефея", x: 2180, y: 500, mag: 3.5 }
      ],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]
    },
    {
      id: "draco",
      name: "Дракон",
      latin: "Draco",
      label: { x: 1570, y: 640 },
      desc:
        "Длинное извилистое созвездие, опоясывающее Малую Медведицу. Когда-то в нём находился Северный полюс мира.",
      facts: [
        "Тубан был полярной звездой около 3000 лет назад.",
        "Созвездие связано с мифом о драконе Ладоне.",
        "Голова дракона образует характерный четырёхугольник."
      ],
      stars: [
        { name: "Эльтанин", x: 1750, y: 340, mag: 2.2 },
        { name: "Растабан", x: 1810, y: 360, mag: 2.8 },
        { name: "Эдасих", x: 1840, y: 440, mag: 3.3 },
        { name: "Тубан", x: 1790, y: 520, mag: 3.6, about: "Альфа Дракона. Была полярной звездой примерно в 2700 году до н. э." },
        { name: "Альдибах", x: 1700, y: 560, mag: 3.2 },
        { name: "Ракис", x: 1610, y: 520, mag: 4.9 }
      ],
      lines: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5]]
    },
    {
      id: "perseus",
      name: "Персей",
      latin: "Perseus",
      label: { x: 1560, y: 890 },
      desc:
        "Созвездие между Кассиопеей и Возничим, богатое звёздными скоплениями. Здесь находится знаменитая переменная звезда Алголь.",
      facts: [
        "Алголь — «демоническая звезда», затменная двойная система.",
        "В Персее виден двойной звёздный кластер h и χ.",
        "Радиант метеорного потока Персеиды лежит в этом созвездии."
      ],
      stars: [
        { name: "Мирфак", x: 1490, y: 680, mag: 1.8, about: "Жёлтый сверхгигант, ярчайшая звезда Персея. Находится примерно в 510 световых годах от Земли." },
        { name: "Алголь", x: 1570, y: 760, mag: 2.1, about: "Затменно-двойная звезда: каждые 2,87 суток её блеск заметно падает. В древности Алголь считали «демонической» звездой." },
        { name: "Атик", x: 1500, y: 800, mag: 2.9 },
        { name: "Кси Персея", x: 1590, y: 820, mag: 4.0 },
        { name: "Эпсилон Персея", x: 1660, y: 770, mag: 2.9 }
      ],
      lines: [[0, 1], [1, 2], [1, 3], [3, 4]]
    },
    {
      id: "andromeda",
      name: "Андромеда",
      latin: "Andromeda",
      label: { x: 2070, y: 880 },
      desc:
        "Созвездие, растянувшееся цепочкой от площади Пегаса. В нём находится туманность Андромеды — ближайшая крупная галактика.",
      facts: [
        "Галактика M31 видна невооружённым глазом на тёмном небе.",
        "Она находится в 2,5 млн световых лет от Земли.",
        "Альферац раньше считался частью созвездия Пегас."
      ],
      stars: [
        { name: "Альферац", x: 1940, y: 700, mag: 2.1, about: "Горячая голубая звезда, соединяющая созвездия Андромеды и Пегаса." },
        { name: "Дельта Андромеды", x: 2020, y: 670, mag: 3.3 },
        { name: "Мирах", x: 2060, y: 760, mag: 2.1, about: "Красный гигант в Андромеде, служит удобным указателем к галактике M31." },
        { name: "Альмах", x: 2130, y: 810, mag: 2.3 },
        { name: "Мю Андромеды", x: 1970, y: 780, mag: 3.9 }
      ],
      lines: [[0, 1], [1, 2], [2, 3], [2, 4]]
    },
    {
      id: "pegasus",
      name: "Пегас",
      latin: "Pegasus",
      label: { x: 1880, y: 1200 },
      desc:
        "Осеннее созвездие с характерным «Большим квадратом». Один из четырёх углов квадрата — звезда Альферац из Андромеды.",
      facts: [
        "Квадрат Пегаса помогает найти созвездие Андромеды.",
        "В Пегасе находится шаровое скопление M15.",
        "У звезды 51 Пегаса впервые обнаружили экзопланету у солнцеподобной звезды."
      ],
      stars: [
        { name: "Маркаб", x: 1780, y: 1000, mag: 2.5 },
        { name: "Шеат", x: 1890, y: 950, mag: 2.4 },
        { name: "Альгениб", x: 1840, y: 1080, mag: 2.8 },
        { name: "Эниф", x: 1990, y: 1110, mag: 2.4 },
        { name: "Хомам", x: 1950, y: 1050, mag: 3.4 }
      ],
      lines: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4]]
    },
    {
      id: "auriga",
      name: "Возничий",
      latin: "Auriga",
      label: { x: 1120, y: 830 },
      desc:
        "Созвездие с яркой Капеллой, видимое зимними вечерами. По форме напоминает пятиугольник.",
      facts: [
        "Капелла — шестая по яркости звезда ночного неба.",
        "Капелла представляет собой двойную систему жёлтых гигантов.",
        "В Возничем находятся рассеянные скопления M36, M37 и M38."
      ],
      stars: [
        { name: "Капелла", x: 1100, y: 590, mag: 0.1, about: "Двойная система из жёлтых гигантов в 43 световых годах от Земли. Шестая по яркости звезда ночного неба." },
        { name: "Менкалинан", x: 1170, y: 650, mag: 1.9 },
        { name: "Махасим", x: 1120, y: 720, mag: 2.7 },
        { name: "Хассалех", x: 1040, y: 690, mag: 2.7 },
        { name: "Альмааз", x: 1050, y: 760, mag: 3.0 }
      ],
      lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]
    },
    {
      id: "taurus",
      name: "Телец",
      latin: "Taurus",
      label: { x: 860, y: 1010 },
      desc:
        "Зимнее созвездие с ярким Альдебараном и рассеянным скоплением Плеяды. Форма напоминает голову быка с рогами.",
      facts: [
        "Плеяды (M45) — одно из самых известных рассеянных скоплений.",
        "Альдебаран — оранжевый гигант в 65 световых годах от нас.",
        "В Тельце находится Крабовидная туманность — остаток сверхновой."
      ],
      stars: [
        { name: "Альдебаран", x: 820, y: 850, mag: 0.9, about: "Оранжевый гигант в 65 световых годах, «глаз» Тельца. Его диаметр примерно в 44 раза больше солнечного." },
        { name: "Эльнат", x: 980, y: 740, mag: 1.7, about: "Оранжевый гигант, один из «рогов» Тельца. Раньше звезду относили и к созвездию Возничего." },
        { name: "Альциона", x: 730, y: 760, mag: 2.9, about: "Ярчайшая звезда Плеяд — молодого рассеянного скопления в Тельце." },
        { name: "Гиадум", x: 810, y: 790, mag: 3.5 },
        { name: "Айн", x: 870, y: 900, mag: 3.5 },
        { name: "Тиангун", x: 940, y: 720, mag: 3.0 }
      ],
      lines: [[1, 3], [3, 0], [0, 4], [3, 2], [1, 5]]
    },
    {
      id: "gemini",
      name: "Близнецы",
      latin: "Gemini",
      label: { x: 1350, y: 1000 },
      desc:
        "Созвездие с двумя яркими звёздами — Кастором и Поллуксом. Находится рядом с Орионом и Тельцом.",
      facts: [
        "Кастор — сложная система из шести звёзд.",
        "Поллукс — ближайший к Солнцу яркий гигант.",
        "В Близнецах находится радиант метеорного потока Геминиды."
      ],
      stars: [
        { name: "Кастор", x: 1320, y: 800, mag: 1.6, about: "Кратная система из шести звёзд, видимая как одна звезда. Находится в 51 световом году от Земли." },
        { name: "Поллукс", x: 1380, y: 850, mag: 1.1, about: "Оранжевый гигант в 34 световых годах. Ближайший к Солнцу яркий гигант." },
        { name: "Мебсута", x: 1300, y: 890, mag: 3.1 },
        { name: "Теджат", x: 1270, y: 940, mag: 2.9 },
        { name: "Васат", x: 1370, y: 940, mag: 3.5 },
        { name: "Альхена", x: 1430, y: 1000, mag: 1.9 }
      ],
      lines: [[0, 1], [0, 2], [2, 3], [1, 4], [4, 5]]
    },
    {
      id: "cygnus",
      name: "Лебедь",
      latin: "Cygnus",
      label: { x: 890, y: 1190 },
      desc:
        "Созвездие в форме креста, летящее вдоль Млечного Пути. Главная звезда — Денеб, один из ярчайших объектов летнего неба.",
      facts: [
        "Денеб входит в Летний треугольник вместе с Вегой и Альтаиром.",
        "Альбирео — красивая цветная двойная звезда.",
        "Созвездие также называют Северным Крестом."
      ],
      stars: [
        { name: "Денеб", x: 970, y: 900, mag: 1.3, about: "Белый сверхгигант в 2 600 световых годах. Один из самых ярких объектов Млечного Пути." },
        { name: "Садр", x: 1010, y: 990, mag: 2.2 },
        { name: "Гиена", x: 950, y: 1070, mag: 2.5 },
        { name: "Дельта Лебедя", x: 1090, y: 1070, mag: 2.9 },
        { name: "Альбирео", x: 1020, y: 1130, mag: 3.1 }
      ],
      lines: [[0, 1], [1, 2], [1, 3], [1, 4]]
    },
    {
      id: "lyra",
      name: "Лира",
      latin: "Lyra",
      label: { x: 1260, y: 1210 },
      desc:
        "Небольшое созвездие с яркой Вегой — одной из самых ярких звёзд неба. Входит в Летний треугольник.",
      facts: [
        "Вега была полярной звездой около 12 000 лет назад.",
        "В Лире находится планетарная туманность Кольцо (M57).",
        "Вега — одна из ближайших к Солнцу ярких звёзд."
      ],
      stars: [
        { name: "Вега", x: 1250, y: 1020, mag: 0.0, about: "Голубая звезда в 25 световых годах от Земли. Одна из самых изученных звёзд и стандарт фотометрической яркости." },
        { name: "Шелиак", x: 1230, y: 1110, mag: 3.5 },
        { name: "Сулафат", x: 1290, y: 1120, mag: 3.2 },
        { name: "Дельта Лиры", x: 1330, y: 1070, mag: 4.3 }
      ],
      lines: [[0, 1], [0, 3], [3, 2], [2, 1]]
    },
    {
      id: "canis-minor",
      name: "Малый Пёс",
      latin: "Canis Minor",
      label: { x: 1500, y: 1170 },
      desc:
        "Маленькое созвездие к востоку от Ориона с ярким Проционом. Вместе с Сириусом и Бетельгейзе образует Зимний треугольник.",
      facts: [
        "Процион — восьмая по яркости звезда ночного неба.",
        "Название созвездия означает «предшествующий псу».",
        "Созвездие легко найти по яркой паре звёзд."
      ],
      stars: [
        { name: "Процион", x: 1470, y: 1090, mag: 0.4, about: "Белая звезда в 11 световых годах, рядом с которой находится белый карлик. Восьмая по яркости звезда неба." },
        { name: "Гомейза", x: 1530, y: 1030, mag: 2.9 }
      ],
      lines: [[0, 1]]
    },
    {
      id: "canis-major",
      name: "Большой Пёс",
      latin: "Canis Major",
      label: { x: 780, y: 1560 },
      desc:
        "Зимнее созвездие с Сириусом — ярчайшей звездой ночного неба. Расположено к юго-востоку от Ориона.",
      facts: [
        "Сириус примерно в 25 раз ярче Солнца.",
        "Сириус — двойная система, рядом с ним находится белый карлик.",
        "В созвездии много ярких голубых гигантов."
      ],
      stars: [
        { name: "Сириус", x: 760, y: 1380, mag: -1.5, about: "Ярчайшая звезда ночного неба. Сириус A — горячая белая звезда, рядом с ней находится белый карлик Сириус B." },
        { name: "Мирзам", x: 720, y: 1440, mag: 1.9 },
        { name: "Везен", x: 800, y: 1480, mag: 1.8 },
        { name: "Адара", x: 860, y: 1530, mag: 1.5 },
        { name: "Алудра", x: 890, y: 1460, mag: 2.4 }
      ],
      lines: [[0, 1], [0, 2], [2, 3], [2, 4]]
    }
  ];

  var state = {
    selected: null,
    showLines: true,
    showLabels: true,
    view: { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, zoom: 1 }
  };

  var canvas = null;
  var ctx = null;
  var panel = null;
  var emptyPanel = null;
  var infoPanel = null;
  var dpr = 1;
  var width = 0;
  var height = 0;
  var fitScale = 1;
  var glowSprite = null;
  var pointers = new Map();
  var drag = null;
  var pinch = null;
  var raf = null;
  var lastFrame = 0;

  var STAR_COLORS = ["#e6f5ff", "#d4e9ff", "#ffffff", "#fff1d6", "#ffe0b8", "#e9f1ff"];

  /* ---------- Математика камеры ---------- */

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function toScreen(x, y) {
    var scale = fitScale * state.view.zoom;
    return {
      x: (x - state.view.x) * scale + width / 2,
      y: (y - state.view.y) * scale + height / 2
    };
  }

  function toWorld(screenX, screenY) {
    var scale = fitScale * state.view.zoom;
    return {
      x: state.view.x + (screenX - width / 2) / scale,
      y: state.view.y + (screenY - height / 2) / scale
    };
  }

  function clampView() {
    if (!width || !height) return;
    var scale = fitScale * state.view.zoom;
    var halfW = width / (2 * scale);
    var halfH = height / (2 * scale);

    if (halfW * 2 >= WORLD_WIDTH) {
      state.view.x = WORLD_WIDTH / 2;
    } else {
      state.view.x = clamp(state.view.x, halfW, WORLD_WIDTH - halfW);
    }

    if (halfH * 2 >= WORLD_HEIGHT) {
      state.view.y = WORLD_HEIGHT / 2;
    } else {
      state.view.y = clamp(state.view.y, halfH, WORLD_HEIGHT - halfH);
    }
  }

  function setViewAtPoint(worldX, worldY, screenX, screenY, zoom) {
    state.view.zoom = clamp(zoom, 0.55, 5);
    var scale = fitScale * state.view.zoom;
    state.view.x = worldX - (screenX - width / 2) / scale;
    state.view.y = worldY - (screenY - height / 2) / scale;
    clampView();
  }

  function zoomAt(screenX, screenY, factor) {
    if (!width) return;
    var world = toWorld(screenX, screenY);
    var nextZoom = clamp(state.view.zoom * factor, 0.55, 5);
    setViewAtPoint(world.x, world.y, screenX, screenY, nextZoom);
    draw(performance.now());
  }

  function resetView() {
    state.view.x = WORLD_WIDTH / 2;
    state.view.y = WORLD_HEIGHT / 2;
    state.view.zoom = 1;
    clampView();
    draw(performance.now());
  }

  /* ---------- Хит-тест ---------- */

  function distanceToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return Math.hypot(px - x1, py - y1);
    var t = clamp(((px - x1) * dx + (py - y1) * dy) / lengthSquared, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function hitTest(screenX, screenY) {
    var best = null;
    var bestDistance = Infinity;

    CONSTELLATIONS.forEach(function (constellation) {
      constellation.stars.forEach(function (star, index) {
        var point = toScreen(star.x, star.y);
        var distance = Math.hypot(point.x - screenX, point.y - screenY);
        var threshold = clamp(15 - star.mag * 1.6, 9, 18);
        if (distance < threshold && distance < bestDistance) {
          bestDistance = distance;
          best = { type: "star", constellation: constellation, starIndex: index };
        }
      });
    });

    if (best) return best;

    // подписи созвездий
    for (var i = 0; i < CONSTELLATIONS.length; i += 1) {
      var constellation = CONSTELLATIONS[i];
      var labelPoint = toScreen(constellation.label.x, constellation.label.y);
      var halfWidth = Math.max(70, constellation.name.length * 8);
      if (
        Math.abs(screenX - labelPoint.x) < halfWidth &&
        Math.abs(screenY - labelPoint.y) < 22
      ) {
        return { type: "constellation", constellation: constellation };
      }
    }

    // линии созвездий
    if (state.showLines) {
      for (var c = 0; c < CONSTELLATIONS.length; c += 1) {
        var item = CONSTELLATIONS[c];
        for (var l = 0; l < item.lines.length; l += 1) {
          var line = item.lines[l];
          var a = toScreen(item.stars[line[0]].x, item.stars[line[0]].y);
          var b = toScreen(item.stars[line[1]].x, item.stars[line[1]].y);
          if (distanceToSegment(screenX, screenY, a.x, a.y, b.x, b.y) < 7) {
            return { type: "constellation", constellation: item };
          }
        }
      }
    }

    return null;
  }

  /* ---------- Панель информации ---------- */

  function selectedConstellationId() {
    if (!state.selected) return null;
    return state.selected.constellation.id;
  }

  function renderPanel() {
    if (!panel || !emptyPanel || !infoPanel) return;

    if (!state.selected) {
      emptyPanel.hidden = false;
      infoPanel.hidden = true;
      infoPanel.innerHTML = "";
      return;
    }

    emptyPanel.hidden = true;
    infoPanel.hidden = false;

    var constellation = state.selected.constellation;

    if (state.selected.type === "constellation") {
      infoPanel.innerHTML = renderConstellationInfo(constellation);
    } else {
      infoPanel.innerHTML = renderStarInfo(constellation, state.selected.starIndex);
    }

    if (window.Polaris) {
      window.Polaris.syncFavoriteButtons();
    }

    // Сигнал для миссии «Полярный сигнал»: выбор объекта на карте.
    if (state.selected) {
      var detail =
        state.selected.type === "star"
          ? {
              module: "sky",
              id: constellation.id + ":" + state.selected.starIndex,
              title: constellation.stars[state.selected.starIndex].name
            }
          : { module: "sky", id: constellation.id, title: constellation.name };
      document.dispatchEvent(new CustomEvent("polaris:discover", { detail: detail }));
    }
  }

  function renderConstellationInfo(constellation) {
    var facts = constellation.facts
      .map(function (fact) {
        return "<li>" + fact + "</li>";
      })
      .join("");

    var stars = constellation.stars
      .map(function (star, index) {
        return (
          '<li><button type="button" data-sky-star="' + index + '">' +
          "<span>" + star.name + "</span><small>" + star.mag.toFixed(1) + "ᵐ</small>" +
          "</button></li>"
        );
      })
      .join("");

    return (
      '<span class="badge">Созвездие</span>' +
      "<h3>" + constellation.name + "</h3>" +
      '<p class="sky-latin">' + constellation.latin + "</p>" +
      "<p>" + constellation.desc + "</p>" +
      "<h4>Интересные факты</h4>" +
      '<ul class="sky-facts">' + facts + "</ul>" +
      "<h4>Яркие звёзды</h4>" +
      '<ul class="star-list">' + stars + "</ul>" +
      '<button class="btn btn-small" type="button" data-fav-type="constellation" data-fav-id="' +
      constellation.id + '" data-fav-title="' + constellation.name + '">' +
      '<svg class="icon"><use href="#icon-heart"></use></svg><span>В избранное</span></button>'
    );
  }

  function renderStarInfo(constellation, index) {
    var star = constellation.stars[index];
    var description =
      star.about ||
      "Звезда в созвездии " + constellation.name + ". На этой карте её положение условное, но название и яркость соответствуют реальному объекту.";

    var facts = [
      "Видимая звёздная величина: " + star.mag.toFixed(1) + " (чем меньше число, тем ярче звезда).",
      "Созвездие: " + constellation.name + " (" + constellation.latin + ").",
      star.mag <= 1.5
        ? "Одна из ярчайших звёзд неба — хорошо видна даже в городе."
        : "Видна невооружённым глазом при ясном тёмном небе."
    ];

    return (
      '<span class="badge badge--violet">Звезда</span>' +
      "<h3>" + star.name + "</h3>" +
      '<p class="sky-latin">' + constellation.name + "</p>" +
      "<p>" + description + "</p>" +
      "<h4>Характеристики</h4>" +
      '<ul class="sky-facts">' +
      facts.map(function (fact) { return "<li>" + fact + "</li>"; }).join("") +
      "</ul>" +
      '<button class="text-link" type="button" data-sky-constellation="' + constellation.id + '">' +
      "Показать всё созвездие <svg class=\"icon\"><use href=\"#icon-arrow\"></use></svg></button>" +
      '<button class="btn btn-small" type="button" data-fav-type="star" data-fav-id="' +
      constellation.id + ":" + index + '" data-fav-title="' + star.name + '">' +
      '<svg class="icon"><use href="#icon-heart"></use></svg><span>В избранное</span></button>'
    );
  }

  function selectObject(hit, scrollToPanel) {
    state.selected = hit;
    renderPanel();
    draw(performance.now());

    if (scrollToPanel && window.innerWidth <= 900 && panel) {
      window.setTimeout(function () {
        panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 80);
    }
  }

  /* ---------- Отрисовка ---------- */

  function createGlowSprite() {
    var sprite = document.createElement("canvas");
    sprite.width = 64;
    sprite.height = 64;
    var spriteCtx = sprite.getContext("2d");
    var gradient = spriteCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(0.18, "rgba(220, 242, 255, 0.85)");
    gradient.addColorStop(0.45, "rgba(150, 210, 255, 0.28)");
    gradient.addColorStop(1, "rgba(120, 180, 255, 0)");
    spriteCtx.fillStyle = gradient;
    spriteCtx.fillRect(0, 0, 64, 64);
    return sprite;
  }

  function draw(time) {
    if (!ctx || !width || !height) return;

    ctx.clearRect(0, 0, width, height);

    var activeId = selectedConstellationId();
    var zoom = state.view.zoom;

    // линии созвездий
    if (state.showLines) {
      CONSTELLATIONS.forEach(function (constellation) {
        var isActive = constellation.id === activeId;
        ctx.beginPath();
        constellation.lines.forEach(function (line) {
          var a = toScreen(constellation.stars[line[0]].x, constellation.stars[line[0]].y);
          var b = toScreen(constellation.stars[line[1]].x, constellation.stars[line[1]].y);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        });
        ctx.strokeStyle = isActive
          ? "rgba(170, 225, 255, 0.75)"
          : "rgba(130, 185, 240, 0.24)";
        ctx.lineWidth = isActive ? 1.6 : 1;
        ctx.stroke();
      });
    }

    // звёзды
    CONSTELLATIONS.forEach(function (constellation, constellationIndex) {
      constellation.stars.forEach(function (star, starIndex) {
        var point = toScreen(star.x, star.y);
        if (point.x < -60 || point.x > width + 60 || point.y < -60 || point.y > height + 60) {
          return;
        }

        var twinkle = 0.72 + Math.sin(time * 0.0011 + constellationIndex * 1.3 + starIndex * 0.8) * 0.2;
        var baseSize = clamp(24 - star.mag * 3.4, 9, 30) * (0.9 + zoom * 0.12);
        var alpha = clamp(twinkle, 0.45, 1);

        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(glowSprite, point.x - baseSize / 2, point.y - baseSize / 2, baseSize, baseSize);

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(point.x, point.y, Math.max(1.1, 3.1 - star.mag * 0.45), 0, Math.PI * 2);
        ctx.fillStyle = STAR_COLORS[(constellationIndex + starIndex) % STAR_COLORS.length];
        ctx.fill();

        var isSelectedStar =
          state.selected &&
          state.selected.type === "star" &&
          state.selected.constellation.id === constellation.id &&
          state.selected.starIndex === starIndex;

        if (isSelectedStar) {
          var ringRadius = 13 + Math.sin(time * 0.004) * 2;
          ctx.beginPath();
          ctx.arc(point.x, point.y, ringRadius, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(180, 230, 255, 0.9)";
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(point.x, point.y, ringRadius + 5, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    });

    ctx.globalAlpha = 1;

    // подписи созвездий
    if (state.showLabels) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if ("letterSpacing" in ctx) ctx.letterSpacing = "2px";

      var labelSize = width < 600 ? 9 : width < 900 ? 10.5 : 12;
      ctx.font = "600 " + labelSize + "px Segoe UI, sans-serif";

      // Активное созвездие рисуем последним, чтобы его подпись не перекрывалась.
      var labels = CONSTELLATIONS.slice().sort(function (a, b) {
        return (a.id === activeId ? 1 : 0) - (b.id === activeId ? 1 : 0);
      });
      var placed = [];

      labels.forEach(function (constellation) {
        var point = toScreen(constellation.label.x, constellation.label.y);
        if (point.x < -100 || point.x > width + 100 || point.y < -30 || point.y > height + 30) {
          return;
        }

        var active = constellation.id === activeId;
        var text = constellation.name.toUpperCase();
        var labelWidth = ctx.measureText(text).width + 14;
        var labelHeight = labelSize + 12;
        var rect = {
          left: point.x - labelWidth / 2,
          right: point.x + labelWidth / 2,
          top: point.y - labelHeight / 2,
          bottom: point.y + labelHeight / 2
        };

        // На узких экранах подписи не должны наезжать друг на друга.
        var overlaps = placed.some(function (other) {
          return !(
            rect.right < other.left ||
            rect.left > other.right ||
            rect.bottom < other.top ||
            rect.top > other.bottom
          );
        });
        if (overlaps && !active) return;

        ctx.fillStyle = active ? "rgba(226, 247, 255, 0.98)" : "rgba(160, 200, 235, 0.58)";
        ctx.shadowColor = active ? "rgba(140, 220, 255, 0.55)" : "transparent";
        ctx.shadowBlur = active ? 12 : 0;
        ctx.fillText(text, point.x, point.y);
        ctx.shadowBlur = 0;
        placed.push(rect);

        if (active && state.selected.type === "constellation") {
          var pulse = 0.5 + Math.sin(time * 0.003) * 0.25;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 46 + pulse * 6, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(167, 139, 250, " + (0.18 + pulse * 0.18) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

      // подписи самых ярких звёзд
      if (zoom >= 1.15) {
        ctx.font = "500 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        CONSTELLATIONS.forEach(function (constellation) {
          constellation.stars.forEach(function (star, starIndex) {
            var isSelected =
              state.selected &&
              state.selected.type === "star" &&
              state.selected.constellation.id === constellation.id &&
              state.selected.starIndex === starIndex;

            if (star.mag > 1.6 && !isSelected) return;

            var point = toScreen(star.x, star.y);
            ctx.fillStyle = isSelected
              ? "rgba(226, 247, 255, 0.95)"
              : "rgba(180, 210, 240, 0.5)";
            ctx.fillText(star.name, point.x, point.y - 13);
          });
        });
      }
    }
  }

  /* ---------- Взаимодействие ---------- */

  function pauseForHidden() {
    return document.hidden;
  }

  function loop(time) {
    raf = window.requestAnimationFrame(loop);
    if (pauseForHidden() || !width || !ctx) return;
    var section = document.getElementById("sky");
    if (!section || !section.classList.contains("is-active")) return;
    if (time - lastFrame < 40) return;
    lastFrame = time;
    draw(time);
  }

  function canvasPoint(event) {
    var rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function handleClick(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var hit = hitTest(clientX - rect.left, clientY - rect.top);
    selectObject(hit, true);
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* ignore */ }
    }

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.classList.add("is-dragging");
    canvas.focus();

    if (pointers.size === 1) {
      var point = Array.from(pointers.values())[0];
      drag = { startX: point.x, startY: point.y, camX: state.view.x, camY: state.view.y, moved: false };
      pinch = null;
    } else if (pointers.size === 2) {
      startPinch();
      if (drag) drag.moved = true;
    }
  }

  function startPinch() {
    var points = Array.from(pointers.values());
    var midX = (points[0].x + points[1].x) / 2;
    var midY = (points[0].y + points[1].y) / 2;
    var rect = canvas.getBoundingClientRect();
    var world = toWorld(midX - rect.left, midY - rect.top);
    pinch = {
      startDistance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) || 1,
      startZoom: state.view.zoom,
      worldX: world.x,
      worldY: world.y,
      moved: false
    };
  }

  function onPointerMove(event) {
    var pointer = pointers.get(event.pointerId);
    if (pointer) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }

    if (!pointers.size) {
      var rect = canvas.getBoundingClientRect();
      var hover = hitTest(event.clientX - rect.left, event.clientY - rect.top);
      canvas.style.cursor = hover ? "pointer" : "grab";
      return;
    }

    if (pointers.size >= 2 && pinch) {
      var points = Array.from(pointers.values());
      var distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) || 1;
      var midX = (points[0].x + points[1].x) / 2;
      var midY = (points[0].y + points[1].y) / 2;
      var rect = canvas.getBoundingClientRect();
      var nextZoom = clamp(pinch.startZoom * (distance / pinch.startDistance), 0.55, 5);

      if (Math.abs(distance - pinch.startDistance) > 6) pinch.moved = true;
      setViewAtPoint(pinch.worldX, pinch.worldY, midX - rect.left, midY - rect.top, nextZoom);
      draw(performance.now());
      return;
    }

    if (drag && pointer) {
      var dx = pointer.x - drag.startX;
      var dy = pointer.y - drag.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
      if (!drag.moved) return;

      var scale = fitScale * state.view.zoom;
      state.view.x = drag.camX - dx / scale;
      state.view.y = drag.camY - dy / scale;
      clampView();
      draw(performance.now());
    }
  }

  function onPointerUp(event) {
    pointers.delete(event.pointerId);

    if (!pointers.size) {
      canvas.classList.remove("is-dragging");
      var wasClick = drag && !drag.moved && !(pinch && pinch.moved);
      drag = null;
      pinch = null;
      if (wasClick) {
        handleClick(event.clientX, event.clientY);
      }
      return;
    }

    if (pointers.size === 1) {
      pinch = null;
      var point = Array.from(pointers.values())[0];
      drag = { startX: point.x, startY: point.y, camX: state.view.x, camY: state.view.y, moved: true };
      canvas.classList.add("is-dragging");
    }
  }

  function onWheel(event) {
    event.preventDefault();
    var point = canvasPoint(event);
    zoomAt(point.x, point.y, event.deltaY < 0 ? 1.14 : 0.88);
  }

  /* ---------- Публичные методы ---------- */

  function resize() {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    fitScale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT) * 0.94;
    clampView();
    draw(performance.now());
  }

  function focusById(type, id) {
    if (type === "constellation") {
      var constellation = CONSTELLATIONS.filter(function (item) {
        return item.id === id;
      })[0];
      if (!constellation) return;
      state.selected = { type: "constellation", constellation: constellation };
      renderPanel();
      state.view.zoom = Math.max(state.view.zoom, 1.15);
      state.view.x = constellation.label.x;
      state.view.y = constellation.label.y;
      clampView();
      draw(performance.now());
      return;
    }

    if (type === "star") {
      var parts = String(id).split(":");
      var target = CONSTELLATIONS.filter(function (item) {
        return item.id === parts[0];
      })[0];
      var index = Number(parts[1]);
      if (!target || !target.stars[index]) return;
      state.selected = { type: "star", constellation: target, starIndex: index };
      renderPanel();
      var star = target.stars[index];
      state.view.zoom = Math.max(state.view.zoom, 1.4);
      state.view.x = star.x;
      state.view.y = star.y;
      clampView();
      draw(performance.now());
    }
  }

  function init() {
    canvas = document.getElementById("skyCanvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    panel = document.getElementById("skyPanel");
    emptyPanel = document.getElementById("skyEmpty");
    infoPanel = document.getElementById("skyInfo");

    glowSprite = createGlowSprite();
    resize();

    window.addEventListener("resize", resize);

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.setAttribute("tabindex", "0");

    canvas.addEventListener("keydown", function (event) {
      var step = 60;
      if (event.key === "ArrowLeft") { state.view.x -= step / (fitScale * state.view.zoom); }
      else if (event.key === "ArrowRight") { state.view.x += step / (fitScale * state.view.zoom); }
      else if (event.key === "ArrowUp") { state.view.y -= step / (fitScale * state.view.zoom); }
      else if (event.key === "ArrowDown") { state.view.y += step / (fitScale * state.view.zoom); }
      else if (event.key === "+" || event.key === "=") { zoomAt(width / 2, height / 2, 1.2); event.preventDefault(); return; }
      else if (event.key === "-") { zoomAt(width / 2, height / 2, 0.83); event.preventDefault(); return; }
      else if (event.key === "0") { resetView(); event.preventDefault(); return; }
      else { return; }
      event.preventDefault();
      clampView();
      draw(performance.now());
    });

    var zoomIn = document.getElementById("skyZoomIn");
    var zoomOut = document.getElementById("skyZoomOut");
    var reset = document.getElementById("skyReset");
    var linesToggle = document.getElementById("skyLines");
    var labelsToggle = document.getElementById("skyLabels");

    if (zoomIn) {
      zoomIn.addEventListener("click", function () {
        zoomAt(width / 2, height / 2, 1.25);
      });
    }
    if (zoomOut) {
      zoomOut.addEventListener("click", function () {
        zoomAt(width / 2, height / 2, 0.8);
      });
    }
    if (reset) {
      reset.addEventListener("click", resetView);
    }
    if (linesToggle) {
      linesToggle.addEventListener("change", function () {
        state.showLines = linesToggle.checked;
        draw(performance.now());
      });
    }
    if (labelsToggle) {
      labelsToggle.addEventListener("change", function () {
        state.showLabels = labelsToggle.checked;
        draw(performance.now());
      });
    }

    if (infoPanel) {
      infoPanel.addEventListener("click", function (event) {
        var starButton = event.target.closest("[data-sky-star]");
        if (starButton && state.selected) {
          var index = Number(starButton.dataset.skyStar);
          state.selected = {
            type: "star",
            constellation: state.selected.constellation,
            starIndex: index
          };
          renderPanel();
          draw(performance.now());
          return;
        }

        var constellationButton = event.target.closest("[data-sky-constellation]");
        if (constellationButton) {
          var found = CONSTELLATIONS.filter(function (item) {
            return item.id === constellationButton.dataset.skyConstellation;
          })[0];
          if (found) {
            state.selected = { type: "constellation", constellation: found };
            renderPanel();
            draw(performance.now());
          }
        }
      });
    }

    renderPanel();
    window.requestAnimationFrame(loop);
  }

  window.SKY_CONSTELLATIONS = CONSTELLATIONS;

  window.SkyMap = {
    init: init,
    resize: resize,
    focusById: focusById,
    reset: resetView
  };
})();
