"use client";

import { useEffect, useMemo, useState } from "react";

import { buildDailyFeed } from "./feed-rules.mjs";
import { searchCatalog } from "./search-rules.mjs";

type PlatformId = "youtube" | "pinterest" | "telegram" | "instagram" | "tiktok" | "facebook";
type PlatformAccess = "library" | "search" | "planned";
type ViewId = "feed" | "search" | "saved" | "settings";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type Material = {
  id: number;
  platform: PlatformId;
  author: string;
  topic: string;
  title: string;
  description: string;
  minutes: number;
  duration: string;
  format: "Коротке відео" | "Відео" | "Дописи" | "Стаття";
  palette: string;
  mark: string;
  sourceUrl: string;
  youtubeId?: string;
  externalQuery?: string;
  feedEligible?: boolean;
  keywords?: string[];
  why: string[];
};

const platforms: Array<{
  id: PlatformId;
  name: string;
  letter: string;
  note: string;
  available: boolean;
  access: PlatformAccess;
}> = [
  { id: "youtube", name: "YouTube", letter: "Y", note: "Перевірена бібліотека й пошук", available: true, access: "library" },
  { id: "pinterest", name: "Pinterest", letter: "P", note: "Пошук пінів за вашою темою", available: true, access: "search" },
  { id: "telegram", name: "Telegram", letter: "TG", note: "Глобальний пошук у Telegram", available: true, access: "search" },
  { id: "instagram", name: "Instagram", letter: "I", note: "Підключення потребує API", available: false, access: "planned" },
  { id: "tiktok", name: "TikTok", letter: "TT", note: "Підключення потребує API", available: false, access: "planned" },
  { id: "facebook", name: "Facebook", letter: "F", note: "Підключення потребує API", available: false, access: "planned" },
];

const availablePlatformIds = platforms.filter((item) => item.available).map((item) => item.id);

const topicOptions = [
  "Здоров’я без міфів",
  "Особисті фінанси",
  "Українська історія",
  "Фотографія",
  "Англійська мова",
  "Наука",
];

const formatOptions = ["Короткі відео", "Довгі відео", "Дописи", "Статті й посилання"];

function pluralizeUk(count: number, one: string, few: string, many: string) {
  const lastTwo = count % 100;
  const last = count % 10;

  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

function materialCount(count: number) {
  return `${count} ${pluralizeUk(count, "матеріал", "матеріали", "матеріалів")}`;
}

function catalogVideo(entry: {
  id: number;
  youtubeId: string;
  author: string;
  topic: string;
  title: string;
  description: string;
  durationSeconds: number;
  palette: string;
  mark: string;
  keywords: string[];
}): Material {
  const minutes = Math.max(1, Math.ceil(entry.durationSeconds / 60));
  const wholeMinutes = Math.floor(entry.durationSeconds / 60);
  const seconds = entry.durationSeconds % 60;
  const duration = wholeMinutes ? `${wholeMinutes} хв${seconds ? ` ${seconds} с` : ""}` : `${seconds} с`;

  return {
    id: entry.id,
    platform: "youtube",
    author: entry.author,
    topic: entry.topic,
    title: entry.title,
    description: entry.description,
    minutes,
    duration,
    format: entry.durationSeconds <= 60 ? "Коротке відео" : "Відео",
    palette: entry.palette,
    mark: entry.mark,
    sourceUrl: `https://www.youtube.com/watch?v=${entry.youtubeId}`,
    youtubeId: entry.youtubeId,
    keywords: entry.keywords,
    why: [
      `Відповідає темі «${entry.topic}».`,
      `Джерело — ${entry.author}.`,
      "Відео перевірене й доступне у вбудованому програвачі.",
    ],
  };
}

function discoveryMaterial(entry: {
  id: number;
  platform: "pinterest" | "telegram";
  topic: string;
  title: string;
  description: string;
  query: string;
  palette: string;
  keywords: string[];
  author?: string;
  sourceUrl?: string;
}): Material {
  const platformName = entry.platform === "pinterest" ? "Pinterest" : "Telegram";
  return {
    id: entry.id,
    platform: entry.platform,
    author: entry.author ?? `${platformName} · публічний пошук`,
    topic: entry.topic,
    title: entry.title,
    description: entry.description,
    minutes: entry.sourceUrl ? 2 : 0,
    duration: entry.sourceUrl ? "2 хв" : "Пошук",
    format: "Дописи",
    palette: entry.palette,
    mark: entry.platform === "pinterest" ? "P" : "TG",
    sourceUrl: entry.sourceUrl ?? (entry.platform === "pinterest"
      ? `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(entry.query)}`
      : "tg://chats/search"),
    externalQuery: entry.sourceUrl ? undefined : entry.query,
    feedEligible: Boolean(entry.sourceUrl),
    keywords: [...entry.keywords, platformName, entry.platform === "pinterest" ? "Пінтерест" : "Телеграм", "добірка", "публічні матеріали"],
    why: [
      `Відповідає темі «${entry.topic}».`,
      `Ви обрали ${platformName} як джерело.`,
      "Вміст прихований і відкриється лише після вашого натискання.",
    ],
  };
}

const catalog: Material[] = [
  {
    id: 1,
    platform: "youtube",
    author: "TED-Ed",
    topic: "Здоров’я без міфів",
    title: "Що відбувається з організмом без сну",
    description: "Коротке наукове пояснення того, як нестача сну впливає на мозок і тіло.",
    minutes: 5,
    duration: "4 хв 35 с",
    format: "Відео",
    palette: "sage",
    mark: "Zz",
    sourceUrl: "https://www.youtube.com/watch?v=dqONk48l5vY",
    youtubeId: "dqONk48l5vY",
    keywords: ["сон", "недосипання", "мозок", "відпочинок", "здоров’я", "sleep"],
    why: [
      "Відповідає вашій темі «Здоров’я без міфів».",
      "Відео доступне у вбудованому програвачі YouTube.",
      "Тривалість вкладається у вашу денну межу уваги.",
    ],
  },
  {
    id: 2,
    platform: "youtube",
    author: "Khan Academy",
    topic: "Особисті фінанси",
    title: "Бюджет за правилом 50/30/20",
    description: "Простий спосіб розподілити дохід між потребами, бажаннями та заощадженнями.",
    minutes: 4,
    duration: "3 хв 11 с",
    format: "Відео",
    palette: "clay",
    mark: "50/30/20",
    sourceUrl: "https://www.youtube.com/watch?v=LKxOamnP8J4",
    youtubeId: "LKxOamnP8J4",
    keywords: ["бюджет", "гроші", "витрати", "заощадження", "50 30 20", "фінанси"],
    why: [
      "Збігається з темою «Особисті фінанси».",
      "Матеріал опублікований освітнім каналом Khan Academy.",
      "Короткий формат залишає час на інші обрані теми.",
    ],
  },
  {
    id: 3,
    platform: "youtube",
    author: "День в Історії Shorts",
    topic: "Українська історія",
    title: "Велика пожежа у Києві: коротко",
    description: "Коротке відео про пожежу 1811 року, яка змінила забудову київського Подолу.",
    minutes: 1,
    duration: "59 с",
    format: "Коротке відео",
    palette: "blue",
    mark: "1811",
    sourceUrl: "https://www.youtube.com/watch?v=Jhdnh_D0RYM",
    youtubeId: "Jhdnh_D0RYM",
    keywords: ["Київ", "Києва", "Поділ", "пожежа", "1811", "історія міста"],
    why: [
      "Ви обрали тему «Українська історія».",
      "Відео триває менше хвилини й відкривається прямо у Стрічці.",
      "Тема урізноманітнює сьогоднішню добірку.",
    ],
  },
  {
    id: 4,
    platform: "youtube",
    author: "John Gress",
    topic: "Фотографія",
    title: "Портрет біля вікна без спалаху",
    description: "Практичний розбір триточкового портретного світла з використанням лише вікна та відбивачів.",
    minutes: 10,
    duration: "9 хв 24 с",
    format: "Відео",
    palette: "plum",
    mark: "f/4",
    sourceUrl: "https://www.youtube.com/watch?v=IGO8nU52LYM",
    youtubeId: "IGO8nU52LYM",
    keywords: ["фотографія", "портрет", "світло", "вікно", "відбивач", "камера"],
    why: [
      "Матеріал відповідає темі «Фотографія».",
      "Це практичний розбір світла, а не нескінченна добірка техніки.",
      "Відео можна відкрити окремо на YouTube, якщо вбудований плеєр заблоковано.",
    ],
  },
  {
    id: 5,
    platform: "youtube",
    author: "English with Jeff",
    topic: "Англійська мова",
    title: "5 ways to say “I’m not sure”",
    description: "П’ять коротких природних фраз для ситуацій, коли ви не впевнені у відповіді.",
    minutes: 1,
    duration: "13 с",
    format: "Коротке відео",
    palette: "amber",
    mark: "5×",
    sourceUrl: "https://www.youtube.com/watch?v=MwlvWnmuJ7w",
    youtubeId: "MwlvWnmuJ7w",
    keywords: ["англійська", "фрази", "розмова", "I am not sure", "speaking"],
    why: [
      "Збігається з темою «Англійська мова».",
      "Формат зручний для дуже короткої паузи.",
      "Відео не запускає наступний матеріал автоматично.",
    ],
  },
  {
    id: 6,
    platform: "youtube",
    author: "James Webb Space Telescope (JWST)",
    topic: "Наука",
    title: "Pillars of Creation: тур з телескопом Webb",
    description: "Короткий офіційний тур крізь знамениті «Стовпи творіння» на зображенні телескопа James Webb.",
    minutes: 2,
    duration: "1 хв 13 с",
    format: "Відео",
    palette: "night",
    mark: "∞",
    sourceUrl: "https://www.youtube.com/watch?v=1__KBHIo_xs",
    youtubeId: "1__KBHIo_xs",
    keywords: ["наука", "космос", "James Webb", "телескоп", "Стовпи творіння", "астрономія"],
    why: [
      "Відповідає вашій темі «Наука».",
      "Джерело — офіційний канал телескопа James Webb.",
      "Короткий формат пояснює одне явище без зайвого скролу.",
    ],
  },
  {
    id: 7,
    platform: "youtube",
    author: "НБУ: фінансова грамотність",
    topic: "Особисті фінанси",
    title: "Як працює банківська система в Україні",
    description: "Вебінар експертів Національного банку про роль банків і рух грошей у фінансовій системі.",
    minutes: 21,
    duration: "20 хв 42 с",
    format: "Відео",
    palette: "moss",
    mark: "НБУ",
    sourceUrl: "https://www.youtube.com/watch?v=DZCse6jE7oU",
    youtubeId: "DZCse6jE7oU",
    keywords: ["НБУ", "банк", "банківська система", "гроші", "фінансова грамотність", "Україна"],
    why: [
      "Продовжує вашу тему «Особисті фінанси».",
      "Джерело — освітній канал Національного банку України.",
      "Довгий матеріал потрапить у добірку лише за достатньої межі часу.",
    ],
  },
  {
    id: 8,
    platform: "youtube",
    author: "TED-Ed",
    topic: "Наука",
    title: "Психологія нераціональних рішень",
    description: "Як упередження та спосіб подання інформації змінюють рішення, які здаються нам раціональними.",
    minutes: 5,
    duration: "4 хв 39 с",
    format: "Відео",
    palette: "rose",
    mark: "1≠100",
    sourceUrl: "https://www.youtube.com/watch?v=V2EMuoM5IX4",
    youtubeId: "V2EMuoM5IX4",
    keywords: ["психологія", "рішення", "когнітивні упередження", "мислення", "поведінка", "наука"],
    why: [
      "Матеріал відповідає темі «Наука».",
      "TED-Ed пояснює поняття на одному завершеному прикладі.",
      "Матеріал не запускається автоматично.",
    ],
  },
  catalogVideo({
    id: 9, youtubeId: "eEWa7cpiyD8", author: "TED-Ed", topic: "Здоров’я без міфів",
    title: "Чи справді потрібно робити 10 000 кроків щодня?",
    description: "Науковий розбір того, чи є 10 000 кроків універсальною нормою щоденної активності.",
    durationSeconds: 326, palette: "sage", mark: "10K",
    keywords: ["здоров’я", "ходьба", "кроки", "активність", "фітнес", "10000 steps"],
  }),
  catalogVideo({
    id: 10, youtubeId: "8V15Z-yyiVg", author: "TED-Ed", topic: "Здоров’я без міфів",
    title: "Як розпізнати модну дієту",
    description: "Як критично оцінити обіцянки популярних дієт та помітити тривожні ознаки.",
    durationSeconds: 274, palette: "clay", mark: "5×",
    keywords: ["здоров’я", "харчування", "дієта", "міфи", "fad diet", "нутриціологія"],
  }),
  catalogVideo({
    id: 11, youtubeId: "b-uX6N4RZjg", author: "NHS", topic: "Здоров’я без міфів",
    title: "Що означають п’ять порцій овочів і фруктів на день",
    description: "Офіційне пояснення NHS щодо щоденної рекомендації овочів і фруктів.",
    durationSeconds: 204, palette: "moss", mark: "5/D",
    keywords: ["здоров’я", "харчування", "овочі", "фрукти", "NHS", "five a day"],
  }),
  catalogVideo({
    id: 12, youtubeId: "hXiGOHamI5Y", author: "Mayo Clinic", topic: "Здоров’я без міфів",
    title: "Шість способів підтримати мотивацію до руху",
    description: "Практичні поради Mayo Clinic для регулярної фізичної активності.",
    durationSeconds: 60, palette: "amber", mark: "6×",
    keywords: ["здоров’я", "спорт", "вправи", "мотивація", "Mayo Clinic", "exercise"],
  }),
  catalogVideo({
    id: 13, youtubeId: "k-RTEIaYvAg", author: "Khan Academy", topic: "Особисті фінанси",
    title: "Спочатку заплати собі: базове правило заощаджень",
    description: "Як спочатку відкладати частину доходу, а вже потім планувати решту витрат.",
    durationSeconds: 238, palette: "clay", mark: "1st",
    keywords: ["фінанси", "заощадження", "бюджет", "дохід", "pay yourself first", "Khan Academy"],
  }),
  catalogVideo({
    id: 14, youtubeId: "jwML94IOW0s", author: "Khan Academy", topic: "Особисті фінанси",
    title: "Що таке кредитний рейтинг",
    description: "Коротке пояснення кредитного рейтингу та його впливу на умови кредитування.",
    durationSeconds: 114, palette: "blue", mark: "CR",
    keywords: ["фінанси", "кредит", "кредитний рейтинг", "борг", "credit score", "Khan Academy"],
  }),
  catalogVideo({
    id: 15, youtubeId: "RLnKf6ojhzQ", author: "Національний банк України", topic: "Особисті фінанси",
    title: "Золоті правила заощаджень",
    description: "Базові правила, які допомагають сформувати звичку регулярно заощаджувати.",
    durationSeconds: 51, palette: "moss", mark: "₴",
    keywords: ["фінанси", "НБУ", "заощадження", "фінансова грамотність", "гроші", "резерв"],
  }),
  catalogVideo({
    id: 16, youtubeId: "odpLMZ6QzHg", author: "Національний банк України", topic: "Особисті фінанси",
    title: "Як розпізнати шахраїв і зберегти гроші",
    description: "Поради Національного банку щодо шахрайських схем і захисту власних коштів.",
    durationSeconds: 106, palette: "rose", mark: "SAFE",
    keywords: ["фінанси", "НБУ", "шахрайство", "кібербезпека", "банківська картка", "захист грошей"],
  }),
  catalogVideo({
    id: 17, youtubeId: "gKmgfu8KxEY", author: "Суспільне Новини", topic: "Українська історія",
    title: "Історія України за три хвилини",
    description: "Стислий огляд ключових періодів української історії від давнини до сучасності.",
    durationSeconds: 183, palette: "blue", mark: "3′",
    keywords: ["Україна", "історія", "Суспільне", "незалежність", "державність", "коротко"],
  }),
  catalogVideo({
    id: 18, youtubeId: "38JRhvLdpdE", author: "Український інститут національної пам’яті", topic: "Українська історія",
    title: "Історія України за 15 хвилин",
    description: "Послідовний огляд української історії з українськими субтитрами.",
    durationSeconds: 950, palette: "night", mark: "15′",
    keywords: ["Україна", "історія", "УІНП", "національна пам’ять", "державність", "субтитри"],
  }),
  catalogVideo({
    id: 19, youtubeId: "gdfsC6hr_xM", author: "Український інститут національної пам’яті", topic: "Українська історія",
    title: "Українці — на захисті Європи",
    description: "Історичний огляд внеску українців у захист Європи в різні періоди.",
    durationSeconds: 358, palette: "moss", mark: "EU",
    keywords: ["Україна", "історія", "Європа", "УІНП", "військова історія", "українці"],
  }),
  catalogVideo({
    id: 20, youtubeId: "odcIbyc91Uo", author: "EdEra", topic: "Українська історія",
    title: "Україна в умовах десталінізації",
    description: "Навчальний огляд політичних і суспільних змін в Україні після смерті Сталіна.",
    durationSeconds: 237, palette: "clay", mark: "1960",
    keywords: ["Україна", "історія", "десталінізація", "СРСР", "ЗНО", "EdEra"],
  }),
  catalogVideo({
    id: 21, youtubeId: "dq0h-fbfAhs", author: "Adobe Photography", topic: "Фотографія",
    title: "Як працює витримка",
    description: "Як витримка впливає на експозицію, різкість і передачу руху у фотографії.",
    durationSeconds: 471, palette: "plum", mark: "1/250",
    keywords: ["фотографія", "витримка", "експозиція", "рух", "shutter speed", "Adobe"],
  }),
  catalogVideo({
    id: 22, youtubeId: "4mjxD7KbE6o", author: "Adobe Photography", topic: "Фотографія",
    title: "Діафрагма і глибина різкості",
    description: "Основи діафрагми: кількість світла, глибина різкості та вибір f-stop.",
    durationSeconds: 369, palette: "sage", mark: "f/2.8",
    keywords: ["фотографія", "діафрагма", "глибина різкості", "aperture", "f-stop", "Adobe"],
  }),
  catalogVideo({
    id: 23, youtubeId: "Edvpu_939l4", author: "B&H Photo Video", topic: "Фотографія",
    title: "ISO, витримка і діафрагма: трикутник експозиції",
    description: "Стисле пояснення трьох головних налаштувань експозиції для початківців.",
    durationSeconds: 211, palette: "amber", mark: "ISO",
    keywords: ["фотографія", "ISO", "витримка", "діафрагма", "експозиція", "exposure triangle"],
  }),
  catalogVideo({
    id: 24, youtubeId: "Qhf4pGA_R2c", author: "B&H Photo Video", topic: "Фотографія",
    title: "П’ять прийомів композиції для вуличної фотографії",
    description: "Практичні способи побудувати виразніший кадр на вулиці.",
    durationSeconds: 265, palette: "blue", mark: "GRID",
    keywords: ["фотографія", "композиція", "вулична фотографія", "street photography", "кадр", "B&H"],
  }),
  catalogVideo({
    id: 25, youtubeId: "Y681hXWwhQY", author: "BBC Learning English", topic: "Англійська мова",
    title: "The benefits of doing nothing — 6 Minute English",
    description: "Практика аудіювання та лексики на тему відпочинку й продуктивності.",
    durationSeconds: 379, palette: "amber", mark: "6′",
    keywords: ["англійська", "BBC", "аудіювання", "лексика", "відпочинок", "6 Minute English"],
  }),
  catalogVideo({
    id: 26, youtubeId: "K5GJt-CRiFk", author: "British Council", topic: "Англійська мова",
    title: "Як перевірити, чи ви правильно зрозуміли англійською",
    description: "Корисні фрази для уточнення та перевірки розуміння співрозмовника.",
    durationSeconds: 218, palette: "sage", mark: "OK?",
    keywords: ["англійська", "British Council", "розмова", "уточнення", "speaking", "understanding"],
  }),
  catalogVideo({
    id: 27, youtubeId: "B5hSjY4-bAw", author: "VOA Learning English", topic: "Англійська мова",
    title: "Everyday Grammar: Simple Present",
    description: "Короткий урок про утворення та використання часу Simple Present.",
    durationSeconds: 139, palette: "blue", mark: "PS",
    keywords: ["англійська", "граматика", "Simple Present", "VOA", "дієслова", "present tense"],
  }),
  catalogVideo({
    id: 28, youtubeId: "I4C2LeIx0OM", author: "Oxford Online English", topic: "Англійська мова",
    title: "Скоромовки для кращої англійської вимови",
    description: "Практика вимови за допомогою скоромовок і повторення складних звуків.",
    durationSeconds: 319, palette: "rose", mark: "R/L",
    keywords: ["англійська", "вимова", "скоромовки", "pronunciation", "tongue twisters", "Oxford"],
  }),
  catalogVideo({
    id: 29, youtubeId: "nJ4d4QEDOYM", author: "NASA Science", topic: "Наука",
    title: "Що таке чорна діра",
    description: "NASA пояснює, як утворюються чорні діри та як учені їх досліджують.",
    durationSeconds: 349, palette: "night", mark: "BH",
    keywords: ["наука", "NASA", "космос", "чорна діра", "астрономія", "black hole"],
  }),
  catalogVideo({
    id: 30, youtubeId: "XR1hqp9GR0Q", author: "NASA Science", topic: "Наука",
    title: "Чому NASA досліджує кристали в космосі",
    description: "Як мікрогравітація допомагає вирощувати й вивчати кристали.",
    durationSeconds: 137, palette: "plum", mark: "◇",
    keywords: ["наука", "NASA", "кристали", "мікрогравітація", "космос", "crystallization"],
  }),
  catalogVideo({
    id: 31, youtubeId: "i0qjDZH-p7E", author: "CERN", topic: "Наука",
    title: "Що таке CERN",
    description: "Офіційне знайомство з прискорювачами частинок і фундаментальною фізикою.",
    durationSeconds: 241, palette: "blue", mark: "CERN",
    keywords: ["наука", "CERN", "фізика", "частинки", "колайдер", "прискорювач"],
  }),
  catalogVideo({
    id: 32, youtubeId: "_Tuou_QcgxI", author: "NOAA Climate", topic: "Наука",
    title: "Як працює Ель-Ніньйо",
    description: "Коротке пояснення NOAA про вплив океану на погоду й клімат.",
    durationSeconds: 127, palette: "sage", mark: "ENSO",
    keywords: ["наука", "NOAA", "клімат", "океан", "погода", "El Niño"],
  }),
  discoveryMaterial({
    id: 33, platform: "pinterest", topic: "Здоров’я без міфів", palette: "sage",
    title: "Чому дорослим потрібно щонайменше сім годин сну",
    description: "Один наочний Pinterest-матеріал про рекомендацію CDC щодо тривалості сну для здоров’я і самопочуття.",
    query: "CDC seven hours sleep", author: "Pinterest · рекомендація CDC", sourceUrl: "https://www.pinterest.com/pin/366761963406553669/", keywords: ["сон", "здоров’я", "самопочуття", "CDC"],
  }),
  discoveryMaterial({
    id: 34, platform: "telegram", topic: "Здоров’я без міфів", palette: "sage",
    title: "Вісім чинників серцево-судинного здоров’я",
    description: "Офіційний допис МОЗ про сон, рух, харчування, тиск та інші щоденні чинники здоров’я серця.",
    query: "серцево-судинне здоров’я", author: "МОЗ України", sourceUrl: "https://t.me/mozofficial/2686", keywords: ["МОЗ", "серце", "сон", "рух", "тиск"],
  }),
  discoveryMaterial({
    id: 35, platform: "pinterest", topic: "Особисті фінанси", palette: "clay",
    title: "Правило бюджету 50/30/20 в одній інфографіці",
    description: "Один Pinterest-матеріал, який наочно розділяє дохід між потребами, бажаннями та заощадженнями.",
    query: "50 30 20 budgeting infographic", author: "Pinterest · бюджет", sourceUrl: "https://www.pinterest.com/pin/1077556648321969895/", keywords: ["бюджет", "гроші", "заощадження", "50 30 20"],
  }),
  discoveryMaterial({
    id: 36, platform: "telegram", topic: "Особисті фінанси", palette: "clay",
    title: "Як обирати надійну фінансову інформацію",
    description: "Офіційний допис НБУ до Global Money Week про фінансову грамотність і перевірку джерел.",
    query: "фінансова грамотність НБУ", author: "Національний банк України", sourceUrl: "https://t.me/nbu_ua/2974", keywords: ["фінанси", "НБУ", "Global Money Week", "джерела"],
  }),
  discoveryMaterial({
    id: 37, platform: "pinterest", topic: "Українська історія", palette: "blue",
    title: "Як Україна стала Україною: історична карта",
    description: "Одна історична карта з регіонами, пам’ятками та культурними орієнтирами України.",
    query: "How Ukraine Became Ukraine map", author: "Pinterest · історична карта", sourceUrl: "https://www.pinterest.com/pin/358176976590364162/", keywords: ["Україна", "історія", "карта", "пам’ятки"],
  }),
  discoveryMaterial({
    id: 38, platform: "telegram", topic: "Українська історія", palette: "blue",
    title: "Голоси Революції гідності",
    description: "Відеоматеріал Українського інституту національної пам’яті зі свідченням Олександра Волчанського.",
    query: "Революція гідності", author: "Український інститут національної пам’яті", sourceUrl: "https://t.me/uinp_gov/1335", keywords: ["Україна", "історія", "Революція гідності", "свідчення"],
  }),
  discoveryMaterial({
    id: 39, platform: "pinterest", topic: "Фотографія", palette: "plum",
    title: "MOTION IN AIR: як передати рух у фотографії",
    description: "Окремий візуальний матеріал Майка Кампау про поєднання динамічного руху, тканини та цифрової обробки.",
    query: "MOTION IN AIR Mike Campau", author: "Mike Campau · Pinterest", sourceUrl: "https://www.pinterest.com/pin/106819822382609800/", keywords: ["фотографія", "рух", "тканина", "обробка", "композиція"],
  }),
  discoveryMaterial({
    id: 40, platform: "telegram", topic: "Фотографія", palette: "plum",
    title: "Канали з практикою фотографії",
    description: "Публічний пошук матеріалів про композицію, світло й обробку фотографій.",
    query: "фотографія композиція світло", keywords: ["фотографія", "композиція", "світло", "обробка"],
  }),
  discoveryMaterial({
    id: 41, platform: "pinterest", topic: "Англійська мова", palette: "amber",
    title: "Dress me up: англійські слова про одяг",
    description: "Одна практична картка з паперовою лялькою для повторення англійської лексики про одяг.",
    query: "Dress me up English paper doll", author: "Pinterest · English learning", sourceUrl: "https://www.pinterest.com/pin/361132463841378227/", keywords: ["англійська", "одяг", "paper doll", "vocabulary"],
  }),
  discoveryMaterial({
    id: 42, platform: "telegram", topic: "Англійська мова", palette: "amber",
    title: "Публічні уроки англійської у Telegram",
    description: "Пошук каналів із короткими уроками, словником і вправами без автоматичного показу дописів.",
    query: "англійська мова уроки vocabulary", keywords: ["англійська", "уроки", "слова", "граматика"],
  }),
  discoveryMaterial({
    id: 43, platform: "pinterest", topic: "Наука", palette: "night",
    title: "Study Like a NASA Expert",
    description: "Одна навчальна картка NASA з порадами, як структурувати підготовку й навчатися уважніше.",
    query: "Study Like a NASA Expert", author: "NASA · Pinterest", sourceUrl: "https://gr.pinterest.com/pin/142567144445826469/", keywords: ["NASA", "наука", "навчання", "підготовка", "study tips"],
  }),
  discoveryMaterial({
    id: 44, platform: "telegram", topic: "Наука", palette: "night",
    title: "Наукові канали й публічні дописи",
    description: "Пошук Telegram за темами науки, космосу та сучасних досліджень.",
    query: "наука космос дослідження", keywords: ["наука", "космос", "дослідження", "технології"],
  }),
];

const storageKey = "strichka:v1";
const storageSchemaVersion = 2;

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "brandCompact" : ""}`} aria-label="Стрічка">
      <span className="brandMark" aria-hidden="true"><i /><i /></span>
      <span>Стрічка</span>
    </div>
  );
}

function PlatformBadge({ id, small = false }: { id: PlatformId; small?: boolean }) {
  const platform = platforms.find((item) => item.id === id)!;
  return (
    <span className={`platformBadge platform-${id} ${small ? "platformBadgeSmall" : ""}`} aria-label={platform.name}>
      {platform.letter}
    </span>
  );
}

function ConcealedPreview({ item, onOpen, compact = false }: { item: Material; onOpen: () => void; compact?: boolean }) {
  const platform = platforms.find((entry) => entry.id === item.platform)!;
  return (
    <button className={`concealedPreview ${compact ? "concealedPreviewCompact" : ""}`} onClick={onOpen} aria-label={`Розкрити матеріал: ${item.title}`}>
      <span className="concealedTop"><PlatformBadge id={item.platform} small /><b>{platform.name} · {item.format}</b><i>Приховано</i></span>
      <span className="concealedWindow" aria-hidden="true"><i /><i /><i /><b>○</b></span>
      <span className="concealedCopy"><b>Вміст не показується наперед</b><small>{item.youtubeId ? "Відео з’явиться лише після вашого натискання." : "Пін, допис або добірка відкриється лише за вашим рішенням."}</small></span>
      <strong>Розкрити матеріал <span>→</span></strong>
    </button>
  );
}

function MaterialMedia({ item, onTelegramOpen }: { item: Material; onTelegramOpen?: (term: string) => void }) {
  const platform = platforms.find((entry) => entry.id === item.platform)!;

  return (
    <section className="materialMedia" aria-label={`Матеріал: ${item.title}`}>
      {item.youtubeId ? (
        <div className={item.format === "Коротке відео" ? "videoFrame videoFrameShort" : "videoFrame"}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?rel=0&playsinline=1`}
            title={item.title}
            loading="eager"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="externalMaterialGate">
          <PlatformBadge id={item.platform} />
          <span>Ви розкрили опис, але зовнішній вміст усе ще не завантажений.</span>
          <h3>Відкрити на {platform.name}?</h3>
          <p>Лише після наступного натискання відкриється офіційний застосунок або сайт платформи.</p>
          {item.sourceUrl.startsWith("http") ? (
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Відкрити на {platform.name} <b>↗</b></a>
          ) : (
            <a href={item.sourceUrl} onClick={() => item.externalQuery && onTelegramOpen?.(item.externalQuery)}>Скопіювати тему й відкрити {platform.name} <b>↗</b></a>
          )}
        </div>
      )}
      {item.youtubeId && <div className="mediaFallback">
        <span>Потрібен інтернет. Стрічка не додає рекламу, але YouTube може показувати власну.</span>
        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
          Відкрити на {platform.name} <b>↗</b>
        </a>
      </div>}
    </section>
  );
}

function LibraryCard({
  item,
  isSaved,
  onOpen,
  onToggleSaved,
}: {
  item: Material;
  isSaved: boolean;
  onOpen: () => void;
  onToggleSaved: () => void;
}) {
  return (
    <article className="libraryCard">
      <ConcealedPreview item={item} onOpen={onOpen} compact />
      <div className="libraryCardBody">
        <div className="libraryCardMeta"><span>{item.topic}</span><i /> <span>{item.duration}</span></div>
        <h2>{item.title}</h2>
        <p className="libraryAuthor">{item.author}</p>
        <p>{item.description}</p>
        <div className="libraryCardActions">
          <button className="openButton" onClick={onOpen}>Розкрити <span>→</span></button>
          <button className={isSaved ? "saveButton saved" : "saveButton"} onClick={onToggleSaved} aria-label={isSaved ? "Видалити зі збережених" : "Зберегти відео"}>{isSaved ? "◆" : "◇"}</button>
        </div>
      </div>
    </article>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <div className="setupProgress" aria-label={`Крок ${step} з 5`}>
      <span>Налаштування Стрічки</span>
      <span>{step}/5</span>
      <div><i style={{ width: `${step * 20}%` }} /></div>
    </div>
  );
}

function InstallGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="modalBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="reasonSheet installSheet" role="dialog" aria-modal="true" aria-labelledby="install-title">
        <div className="sheetHandle" />
        <button className="sheetClose" onClick={onClose} aria-label="Закрити">×</button>
        <span className="stepKicker">Застосунок для телефона</span>
        <h2 id="install-title">Встановити Стрічку</h2>
        <div className="installSteps">
          <div><span>1</span><p><b>На iPhone</b><small>Відкрийте сторінку в Safari, натисніть «Поділитися» ↑, потім «На початковий екран».</small></p></div>
          <div><span>2</span><p><b>На Android</b><small>Відкрийте сторінку в Chrome, натисніть меню ⋮ і виберіть «Встановити застосунок».</small></p></div>
        </div>
        <div className="readyPromise">GitHub-версія публічна. Входити в ChatGPT або GitHub на телефоні не потрібно.</div>
        <button className="primaryButton wideButton" onClick={onClose}>Зрозуміло</button>
      </section>
    </div>
  );
}

export function StrichkaApp() {
  const [stage, setStage] = useState(0);
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>(availablePlatformIds);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([
    "Здоров’я без міфів",
    "Особисті фінанси",
    "Українська історія",
  ]);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(["Короткі відео", "Довгі відео", "Дописи", "Статті й посилання"]);
  const [dailyLimit, setDailyLimit] = useState(20);
  const [customTopic, setCustomTopic] = useState("");
  const [view, setView] = useState<ViewId>("feed");
  const [saved, setSaved] = useState<number[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [reasonId, setReasonId] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [todayLabel, setTodayLabel] = useState("Сьогодні");
  const [todayKey, setTodayKey] = useState("initial");
  const [searchQuery, setSearchQuery] = useState("");
  const [libraryFilter, setLibraryFilter] = useState("mine");
  const [visibleResultCount, setVisibleResultCount] = useState(12);
  const [showSourceUpgrade, setShowSourceUpgrade] = useState(false);

  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const value = JSON.parse(raw);
          const isLegacyPreference = value.schemaVersion !== storageSchemaVersion;
          if (isLegacyPreference || value.socialUpgradePrompt === true) setShowSourceUpgrade(true);
          if (value.onboarded === true) setStage(6);
          if (Array.isArray(value.platforms)) {
            const restoredPlatforms = value.platforms.filter((id: unknown): id is PlatformId =>
              typeof id === "string" && availablePlatformIds.includes(id as PlatformId)
            );
            setSelectedPlatforms(restoredPlatforms);
          }
          if (Array.isArray(value.topics)) setSelectedTopics(value.topics);
          if (Array.isArray(value.formats)) setSelectedFormats(value.formats);
          if ([10, 20, 30].includes(value.dailyLimit)) setDailyLimit(value.dailyLimit);
          if (Array.isArray(value.saved)) setSaved(value.saved);
          if (Array.isArray(value.hidden)) setHidden(value.hidden);
        }
      } catch {
        // A cleared or malformed local preference should never block the app.
      }
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(restoreTimer);
  }, []);

  useEffect(() => {
    if (!hydrated || stage < 6) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        schemaVersion: storageSchemaVersion,
        onboarded: true,
        platforms: selectedPlatforms,
        topics: selectedTopics,
        formats: selectedFormats,
        dailyLimit,
        saved,
        hidden,
        socialUpgradePrompt: showSourceUpgrade,
      }));
    } catch {
      // Device-local persistence is a convenience, not a requirement.
    }
  }, [hydrated, stage, selectedPlatforms, selectedTopics, selectedFormats, dailyLimit, saved, hidden, showSourceUpgrade]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
  }, [view]);

  useEffect(() => {
    const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
    const deviceStateFrame = window.requestAnimationFrame(() => {
      setIsStandalone(
        window.matchMedia("(display-mode: standalone)").matches ||
        navigatorWithStandalone.standalone === true
      );

      const formattedDate = new Intl.DateTimeFormat("uk-UA", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date());
      setTodayLabel(formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1));
      setTodayKey(new Intl.DateTimeFormat("en-CA").format(new Date()));
    });

    let reloadStarted = false;
    const shouldReloadOnControllerChange = "serviceWorker" in navigator && Boolean(navigator.serviceWorker.controller);
    const handleControllerChange = () => {
      if (!shouldReloadOnControllerChange || reloadStarted) return;
      reloadStarted = true;
      window.location.reload();
    };

    if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "localhost")) {
      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).then((registration) => registration.update()).catch(() => {
        // The app remains usable online even if this browser blocks offline support.
      });
    }

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      setShowInstallGuide(false);
      setToast("Стрічку встановлено на телефон.");
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.cancelAnimationFrame(deviceStateFrame);
      if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const feed = useMemo(() => buildDailyFeed(catalog, {
    selectedPlatforms,
    selectedTopics,
    selectedFormats,
    hidden,
    dailyLimit,
    rotationKey: todayKey,
  }), [selectedPlatforms, selectedTopics, selectedFormats, hidden, dailyLimit, todayKey]);

  const libraryResults = useMemo(() => {
    let scopedCatalog = catalog;
    if (libraryFilter === "mine") {
      scopedCatalog = catalog.filter((item) =>
        selectedTopics.includes(item.topic) ||
        selectedTopics.some((topic) => searchCatalog([item], { query: topic }).length > 0)
      );
    } else if (libraryFilter !== "all") {
      scopedCatalog = catalog.filter((item) => item.topic === libraryFilter);
    }

    return searchCatalog(scopedCatalog, { query: searchQuery, hidden });
  }, [libraryFilter, searchQuery, selectedTopics, hidden]);

  const visibleLibraryResults = libraryResults.slice(0, visibleResultCount);
  const externalSearchTerm = searchQuery.trim() || (topicOptions.includes(libraryFilter) ? libraryFilter : "");
  const effectiveSearchTerm = externalSearchTerm || "освітні відео українською";
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(effectiveSearchTerm)}`;
  const pinterestSearchUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(effectiveSearchTerm)}`;

  const totalMinutes = feed.reduce((sum, item) => sum + item.minutes, 0);
  const activeReason = catalog.find((item) => item.id === reasonId) ?? null;
  const activeMaterial = catalog.find((item) => item.id === openId) ?? null;

  function togglePlatform(id: PlatformId) {
    if (!availablePlatformIds.includes(id)) return;
    setSelectedPlatforms((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if ((id === "pinterest" || id === "telegram") && !selectedFormats.includes("Дописи")) {
        setSelectedFormats((formats) => [...formats, "Дописи"]);
        setToast("Формат «Дописи» увімкнено, щоб нове джерело з’явилося у спільній Стрічці.");
      }
      return [...current, id];
    });
  }

  function toggleTopic(topic: string) {
    setSelectedTopics((current) => current.includes(topic) ? current.filter((item) => item !== topic) : [...current, topic]);
  }

  function toggleFormat(format: string) {
    setSelectedFormats((current) => current.includes(format) ? current.filter((item) => item !== format) : [...current, format]);
  }

  function chooseLibraryFilter(filter: string) {
    setLibraryFilter(filter);
    setVisibleResultCount(12);
  }

  function updateSearchQuery(value: string) {
    setSearchQuery(value);
    setVisibleResultCount(12);
  }

  async function copyTelegramTerm(term: string) {
    try {
      await navigator.clipboard.writeText(term);
      setToast(`Запит «${term}» скопійовано. Вставте його в пошук Telegram.`);
    } catch {
      setToast(`Відкрийте пошук Telegram і введіть: ${term}`);
    }
  }

  function addCustomTopic() {
    const topic = customTopic.trim();
    if (!topic || selectedTopics.includes(topic) || selectedTopics.length >= 7) return;
    setSelectedTopics((current) => [...current, topic]);
    setCustomTopic("");
  }

  function showDemo() {
    setSelectedPlatforms(availablePlatformIds);
    setSelectedTopics(topicOptions.slice(0, 5));
    setSelectedFormats(formatOptions);
    setShowSourceUpgrade(false);
    setStage(6);
  }

  function enableNewSources() {
    setSelectedPlatforms((current) => Array.from(new Set<PlatformId>([...current, "pinterest", "telegram"])));
    setSelectedFormats((current) => current.includes("Дописи") ? current : [...current, "Дописи"]);
    setShowSourceUpgrade(false);
    setToast("Pinterest і Telegram додано до спільної Стрічки.");
  }

  function finishSetup() {
    setStage(6);
  }

  function resetApp() {
    try { window.localStorage.removeItem(storageKey); } catch {}
    setStage(0);
    setView("feed");
    setSelectedPlatforms(availablePlatformIds);
    setSelectedTopics(topicOptions.slice(0, 3));
    setSelectedFormats(formatOptions);
    setDailyLimit(20);
    setSaved([]);
    setHidden([]);
    setSearchQuery("");
    setLibraryFilter("mine");
    setVisibleResultCount(12);
    setShowSourceUpgrade(false);
  }

  function toggleSaved(id: number) {
    const willSave = !saved.includes(id);
    setSaved((current) => willSave ? [...current, id] : current.filter((item) => item !== id));
    setToast(willSave ? "Збережено на потім." : "Видалено зі збережених.");
  }

  function hideMaterial(id: number) {
    setHidden((current) => [...current, id]);
    setReasonId(null);
    setToast("Зрозуміло. Показуватимемо менше такого.");
  }

  async function requestInstall() {
    if (!installPrompt) {
      setShowInstallGuide(true);
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === "dismissed") setShowInstallGuide(true);
  }

  if (stage === 0) {
    return (
      <>
      <main className="welcomePage">
        <header className="welcomeHeader"><Brand /><span>Ваша увага належить вам</span></header>
        <div className="welcomeLayout">
          <section className="welcomeCopy">
            <div className="quietBadge"><span /> Спокійний простір для змісту</div>
            <h1>Менше шуму.<br /><em>Більше вашого.</em></h1>
            <p>Стрічка змішує YouTube, Pinterest і Telegram в одну спокійну добірку. Ви бачите опис, а саме відео, пін чи допис залишаються прихованими до натискання.</p>
            <div className="promiseRow">
              <span>Без власної реклами</span><i />
              <span>Без нескінченного скролу</span><i />
              <span>Без випадкових тем</span>
            </div>
            <div className="welcomeActions">
              <button className="primaryButton" onClick={() => setStage(1)}>Налаштувати Стрічку <span>→</span></button>
              <button className="textButton" onClick={showDemo}>Переглянути демо</button>
            </div>
            {!isStandalone && <button className="installLink" onClick={requestInstall}>⌂ Встановити на телефон</button>}
            <small>Ви обираєте джерела, теми й час. Стрічка дотримується цих меж.</small>
          </section>
          <section className="planPreview" aria-label="Приклад добірки">
            <div className="previewTop"><span>Ваша добірка</span><b>10 хв</b></div>
            <div className="previewDate">Сьогодні · 3 матеріали</div>
            <div className="previewRibbon" aria-hidden="true">
              <span className="ribbonLine" />
              <div><i>1</i><p><b>Здоров’я без міфів</b><small>5 хв · відео</small></p></div>
              <div><i>2</i><p><b>Особисті фінанси</b><small>4 хв · відео</small></p></div>
              <div><i>3</i><p><b>Українська історія</b><small>1 хв · коротке відео</small></p></div>
              <div><i>✓</i><p><b>На сьогодні все</b><small>Решту часу залишаємо вам</small></p></div>
            </div>
            <div className="previewPlatforms">
              {platforms.filter((item) => item.available).map((item) => <PlatformBadge key={item.id} id={item.id} />)}
              <span>YouTube, Pinterest і Telegram доступні</span>
            </div>
          </section>
        </div>
        <footer className="welcomeFooter"><span>Стрічка не використовує швидкість скролу чи час утримання для рекомендацій.</span><span>Кінцева добірка. Щодня.</span></footer>
      </main>
      {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}
      </>
    );
  }

  if (stage > 0 && stage < 6) {
    return (
      <main className="setupPage">
        <header className="setupHeader"><Brand compact /><Progress step={stage} /><button className="closeSetup" onClick={() => setStage(0)} aria-label="Закрити налаштування">×</button></header>
        <section className="setupCard">
          {stage === 1 && (
            <>
              <div className="stepKicker">Крок 1 · Джерела</div>
              <h1>Додайте свої джерела</h1>
              <p className="stepLead">Оберіть сервіси, якими користуєтеся. Стрічка нічого не публікує і не пише від вашого імені.</p>
              <fieldset className="platformPicker">
                <legend className="srOnly">Соціальні мережі</legend>
                {platforms.map((item) => {
                  const checked = selectedPlatforms.includes(item.id);
                  return (
                    <label key={item.id} className={`${checked ? "selected" : ""} ${item.available ? "" : "unavailable"}`.trim()}>
                      <input type="checkbox" checked={checked} disabled={!item.available} onChange={() => togglePlatform(item.id)} />
                      <PlatformBadge id={item.id} />
                      <span><b>{item.name}</b><small>{item.note}</small></span>
                      <i>{item.available ? (checked ? "Обрано" : "Обрати") : "Наступна версія"}</i>
                    </label>
                  );
                })}
              </fieldset>
              <div className="privacyNote"><span>○</span><p><b>YouTube, Pinterest і Telegram уже працюють</b><small>YouTube має вбудовану бібліотеку. Pinterest і Telegram відкривають офіційний пошук лише після вашого натискання.</small></p></div>
              <button className="primaryButton wideButton" disabled={!selectedPlatforms.length} onClick={() => setStage(2)}>Обрати теми <span>→</span></button>
            </>
          )}

          {stage === 2 && (
            <>
              <div className="stepKicker">Крок 2 · Інтереси</div>
              <h1>Чому ви хочете приділяти час?</h1>
              <p className="stepLead">Оберіть або додайте від 3 до 7 тем. Що конкретніше формулювання, то точнішою буде добірка.</p>
              <div className="topicInputRow">
                <input value={customTopic} onChange={(event) => setCustomTopic(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addCustomTopic()} placeholder="Наприклад, історія Києва" aria-label="Нова тема" />
                <button onClick={addCustomTopic} disabled={!customTopic.trim() || selectedTopics.length >= 7}>Додати</button>
              </div>
              <div className="specificHint">“Силові тренування після 40” точніше, ніж просто “спорт”.</div>
              <div className="topicChips">
                {topicOptions.map((topic) => <button key={topic} className={selectedTopics.includes(topic) ? "active" : ""} onClick={() => toggleTopic(topic)}><span>{selectedTopics.includes(topic) ? "✓" : "+"}</span>{topic}</button>)}
                {selectedTopics.filter((topic) => !topicOptions.includes(topic)).map((topic) => <button key={topic} className="active" onClick={() => toggleTopic(topic)}><span>✓</span>{topic}</button>)}
              </div>
              <div className="selectionCount"><span>{selectedTopics.length} із 7 тем</span><span className={selectedTopics.length >= 3 ? "valid" : ""}>{selectedTopics.length >= 3 ? "Достатньо для добірки" : "Оберіть ще теми"}</span></div>
              <div className="stepActions"><button className="backButton" onClick={() => setStage(1)}>← Назад</button><button className="primaryButton" disabled={selectedTopics.length < 3} onClick={() => setStage(3)}>Обрати формати <span>→</span></button></div>
            </>
          )}

          {stage === 3 && (
            <>
              <div className="stepKicker">Крок 3 · Формати</div>
              <h1>Які матеріали вам зручні?</h1>
              <p className="stepLead">Оберіть усе, що підходить. Це можна змінити будь-коли.</p>
              <fieldset className="formatPicker">
                <legend className="srOnly">Формати матеріалів</legend>
                {formatOptions.map((format, index) => {
                  const active = selectedFormats.includes(format);
                  const symbols = ["▶", "▰", "¶", "↗"];
                  return <label key={format} className={active ? "selected" : ""}><input type="checkbox" checked={active} onChange={() => toggleFormat(format)} /><span>{symbols[index]}</span><b>{format}</b><i>{active ? "✓" : "+"}</i></label>;
                })}
              </fieldset>
              <div className="filterPromise"><i>✓</i><span><b>Спершу опис, потім вміст</b><small>Жодне відео, зображення чи допис не з’явиться перед очима, доки ви самі його не розкриєте.</small></span></div>
              <div className="stepActions"><button className="backButton" onClick={() => setStage(2)}>← Назад</button><button className="primaryButton" disabled={!selectedFormats.length} onClick={() => setStage(4)}>Встановити час <span>→</span></button></div>
            </>
          )}

          {stage === 4 && (
            <>
              <div className="stepKicker">Крок 4 · Межа уваги</div>
              <h1>Скільки часу ви хочете приділяти Стрічці?</h1>
              <p className="stepLead">Після цього часу добірка зупиниться. Продовжити можна буде лише вручну.</p>
              <div className="timePicker">
                {[10, 20, 30].map((time) => <button key={time} className={dailyLimit === time ? "active" : ""} onClick={() => setDailyLimit(time)}><b>{time}</b><span>хвилин</span>{dailyLimit === time && <i>✓</i>}</button>)}
              </div>
              <div className="dayPreview"><div className="miniRing" style={{ "--ring": `${Math.min(dailyLimit / 30 * 100, 100)}%` } as React.CSSProperties}><span>{dailyLimit}</span></div><p><b>Одна завершена добірка на день</b><small>Орієнтовно {dailyLimit <= 10 ? "3–4 матеріали" : dailyLimit <= 20 ? "5–7 матеріалів" : "8–10 матеріалів"}. Без автопродовження.</small></p></div>
              <div className="stepActions"><button className="backButton" onClick={() => setStage(3)}>← Назад</button><button className="primaryButton" onClick={() => setStage(5)}>Перевірити <span>→</span></button></div>
            </>
          )}

          {stage === 5 && (
            <div className="readyStep">
              <div className="readyMark"><span /><span /></div>
              <div className="stepKicker">Усе готово</div>
              <h1>Ваша Стрічка має межі</h1>
              <p className="stepLead">Ми підбиратимемо лише те, що відповідає вашим темам, джерелам і часу.</p>
              <div className="summaryGrid">
                <div><span>Джерела</span><b>{selectedPlatforms.length}</b><small>{selectedPlatforms.map((id) => platforms.find((p) => p.id === id)?.name).join(" · ")}</small></div>
                <div><span>Теми</span><b>{selectedTopics.length}</b><small>{selectedTopics.slice(0, 2).join(" · ")}{selectedTopics.length > 2 ? ` · +${selectedTopics.length - 2}` : ""}</small></div>
                <div><span>Час на день</span><b>{dailyLimit} хв</b><small>Кінцева добірка без автозапуску</small></div>
              </div>
              <div className="readyPromise">Стрічка не змінюватиме ваші теми без вас. Реакції лише уточнюють правила, які ви вже обрали.</div>
              <button className="primaryButton wideButton" onClick={finishSetup}>Відкрити Стрічку <span>→</span></button>
              <button className="textButton" onClick={() => setStage(1)}>Змінити налаштування</button>
            </div>
          )}
        </section>
        <footer className="setupFooter">Налаштування зберігаються лише на цьому пристрої у прототипі.</footer>
      </main>
    );
  }

  const savedItems = catalog.filter((item) => saved.includes(item.id));
  return (
    <main className="appPage">
      <aside className="sideNav">
        <Brand compact />
        <nav aria-label="Основна навігація">
          <button className={view === "feed" ? "active" : ""} aria-current={view === "feed" ? "page" : undefined} onClick={() => setView("feed")}><span>◉</span>Стрічка</button>
          <button className={view === "search" ? "active" : ""} aria-current={view === "search" ? "page" : undefined} onClick={() => setView("search")}><span>⌕</span>Пошук</button>
          <button className={view === "saved" ? "active" : ""} aria-current={view === "saved" ? "page" : undefined} onClick={() => setView("saved")}><span>◇</span>Збережене {saved.length > 0 && <i>{saved.length}</i>}</button>
          <button className={view === "settings" ? "active" : ""} aria-current={view === "settings" ? "page" : undefined} onClick={() => setView("settings")}><span>≡</span>Налаштування</button>
        </nav>
        <div className="attentionCard">
          <div className="attentionTop"><span>Обсяг добірки</span><b>{totalMinutes} хв</b></div>
          <small>{materialCount(feed.length)} із чітким кінцем</small>
        </div>
        <div className="sideBottom"><span className="statusDot" /> Усе працює спокійно</div>
      </aside>

      <section className="appMain">
        <header className="mobileAppHeader"><Brand compact /><button onClick={() => setView("settings")} aria-label="Відкрити налаштування">•••</button></header>
        {view === "feed" && (
          <>
            <header className="feedHeader">
              <div><div className="feedDate">{todayLabel}</div><h1>Сьогодні у Стрічці</h1><p>{feed.length ? `${materialCount(feed.length)} · приблизно ${totalMinutes} хв` : "Добірка відповідає лише вашим правилам"}</p></div>
              <div className="sourceStack" aria-label={`${selectedPlatforms.length} ${pluralizeUk(selectedPlatforms.length, "підключене джерело", "підключені джерела", "підключених джерел")}`}>
                {selectedPlatforms.map((id) => <PlatformBadge key={id} id={id} small />)}<span>{selectedPlatforms.length}</span>
              </div>
            </header>

            {feed.length > 0 ? (
              <>
                {showSourceUpgrade && (
                  <section className="sourceUpgradeBanner" aria-label="Нові джерела">
                    <div className="sourceUpgradeBadges"><PlatformBadge id="pinterest" /><PlatformBadge id="telegram" /></div>
                    <div><span className="eyebrow">Нові джерела</span><h2>Додати Pinterest і Telegram?</h2><p>Вони з’являться у цій самій вертикальній Стрічці. Ваші попередні налаштування не змінено без дозволу.</p></div>
                    <div className="sourceUpgradeActions"><button className="primaryButton" onClick={enableNewSources}>Додати до Стрічки</button><button onClick={() => setShowSourceUpgrade(false)}>Не зараз</button></div>
                  </section>
                )}
                <section className="sessionBanner">
                  <div className="timeRing" style={{ "--ring": `${Math.min(totalMinutes / dailyLimit * 100, 100)}%` } as React.CSSProperties}><span><b>{totalMinutes}</b><small>хв</small></span></div>
                  <div><span className="eyebrow">Ваша добірка готова</span><h2>Одна спільна Стрічка</h2><p>Усі джерела змішані зверху вниз, а вміст кожного матеріалу закритий.</p></div>
                  <button className="primaryButton" onClick={() => document.getElementById("daily-feed")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Гортати <span>↓</span></button>
                </section>

                <div className="libraryPrompt"><span><b>{materialCount(catalog.length)} у бібліотеці</b><small>YouTube, Pinterest і Telegram — в одному пошуку та одній вертикальній Стрічці.</small></span><button onClick={() => setView("search")}>Відкрити пошук <span>→</span></button></div>

                <section className="materialFeed" id="daily-feed" aria-live="polite">
                  <span className="feedRibbon" aria-hidden="true" />
                  {feed.map((item, index) => (
                    <article className="materialCard" key={item.id} style={{ "--delay": `${index * 45}ms` } as React.CSSProperties}>
                      <ConcealedPreview item={item} onOpen={() => setOpenId(item.id)} />
                      <div className="materialBody">
                        <div className="topicLabel">{item.topic}</div>
                        <div className="materialMeta"><PlatformBadge id={item.platform} small /><span>{platforms.find((p) => p.id === item.platform)?.name}</span><i /> <span>{item.author}</span><i /> <span>{item.duration}</span></div>
                        <h2>{item.title}</h2>
                        <p>{item.description}</p>
                        <button className="whyButton" onClick={() => setReasonId(item.id)}>◎ Чому це тут?</button>
                        <div className="cardActions">
                          <button className="openButton" onClick={() => setOpenId(item.id)}>Розкрити матеріал <span>→</span></button>
                          <button className={saved.includes(item.id) ? "saveButton saved" : "saveButton"} onClick={() => toggleSaved(item.id)} aria-label={saved.includes(item.id) ? "Видалити зі збережених" : "Зберегти матеріал"}>{saved.includes(item.id) ? "◆" : "◇"}</button>
                          <button className="moreButton" onClick={() => hideMaterial(item.id)} aria-label="Показувати менше такого">•••</button>
                        </div>
                      </div>
                    </article>
                  ))}
                  <div className="endOfFeed">
                    <span className="endLoop" aria-hidden="true"><i /><i /></span>
                    <h2>На сьогодні все</h2>
                    <p>Решту часу залишаємо вам.</p>
                    <button onClick={() => setView("search")}>Знайти інший матеріал</button>
                  </div>
                </section>
              </>
            ) : (
              <section className="emptyState"><span className="endLoop"><i /><i /></span><h2>Сьогодні нічого зайвого</h2><p>Нових матеріалів, які відповідають вашим темам, джерелам і форматам, немає. Ми не підмішуватимемо випадкове.</p><button className="primaryButton" onClick={() => setView("settings")}>Перевірити налаштування</button></section>
            )}
          </>
        )}

        {view === "search" && (
          <section className="secondaryView libraryView">
            <header><span className="feedDate">Ваші теми у різних джерелах</span><h1>Бібліотека та пошук</h1><p>{materialCount(catalog.length)} з YouTube, Pinterest і Telegram. Сам вміст усюди прихований до натискання.</p></header>

            <form className="librarySearch" role="search" onSubmit={(event) => event.preventDefault()}>
              <label htmlFor="video-search">Що ви хочете знайти?</label>
              <div className="librarySearchBox">
                <span aria-hidden="true">⌕</span>
                <input id="video-search" type="search" enterKeyHint="search" value={searchQuery} onChange={(event) => updateSearchQuery(event.target.value)} placeholder="Наприклад: сон, бюджет, Київ, фотографія" autoComplete="off" />
                {searchQuery && <button type="button" onClick={() => updateSearchQuery("")} aria-label="Очистити пошук">×</button>}
              </div>
            </form>

            <div className="libraryFilters" aria-label="Фільтр бібліотеки">
              <button className={libraryFilter === "mine" ? "active" : ""} aria-pressed={libraryFilter === "mine"} onClick={() => chooseLibraryFilter("mine")}>Мої теми</button>
              <button className={libraryFilter === "all" ? "active" : ""} aria-pressed={libraryFilter === "all"} onClick={() => chooseLibraryFilter("all")}>Усі теми</button>
              {topicOptions.map((topic) => <button key={topic} className={libraryFilter === topic ? "active" : ""} aria-pressed={libraryFilter === topic} onClick={() => chooseLibraryFilter(topic)}>{topic}</button>)}
            </div>

            <div className="libraryResultHeader">
              <div><span>{searchQuery ? "Результати пошуку" : libraryFilter === "mine" ? "Для ваших тем" : "Огляд бібліотеки"}</span><h2>{searchQuery ? `«${searchQuery}»` : libraryFilter === "all" ? "Усі перевірені відео" : libraryFilter === "mine" ? "Те, що відповідає вашим інтересам" : libraryFilter}</h2></div>
              <span role="status">Знайдено {materialCount(libraryResults.length)}</span>
            </div>

            {visibleLibraryResults.length > 0 ? (
              <>
                <div className="libraryGrid">
                  {visibleLibraryResults.map((item) => <LibraryCard key={item.id} item={item} isSaved={saved.includes(item.id)} onOpen={() => setOpenId(item.id)} onToggleSaved={() => toggleSaved(item.id)} />)}
                </div>
                {visibleResultCount < libraryResults.length && <button className="loadMoreButton" onClick={() => setVisibleResultCount((count) => count + 12)}>Показати ще {Math.min(12, libraryResults.length - visibleResultCount)} <span>↓</span></button>}
              </>
            ) : (
              <section className="emptyState libraryEmpty"><span>⌕</span><h2>За цим запитом нічого не знайдено</h2><p>Спробуйте коротший запит або відкрийте пошук в усіх темах.</p><div><button className="primaryButton" onClick={() => chooseLibraryFilter("all")}>Шукати в усіх темах</button><button onClick={() => updateSearchQuery("")}>Очистити пошук</button></div></section>
            )}

            <section className="networkSearch" aria-labelledby="network-search-title">
              <header>
                <span>Потрібно ще більше?</span>
                <h2 id="network-search-title">Пошук у соціальних мережах</h2>
                <p>Запит «{effectiveSearchTerm}» буде передано або скопійовано лише після вашого натискання.</p>
              </header>
              <div className="networkSearchGrid">
                <article className={`networkSearchCard network-youtube ${selectedPlatforms.includes("youtube") ? "selected" : ""}`}>
                  <div className="networkSearchTop"><PlatformBadge id="youtube" /><span><b>YouTube</b><small>Відео з усього YouTube</small></span></div>
                  <button className="networkSourceToggle" onClick={() => togglePlatform("youtube")}>{selectedPlatforms.includes("youtube") ? "✓ У моїх джерелах" : "+ Додати до джерел"}</button>
                  <a href={youtubeSearchUrl} target="_blank" rel="noopener noreferrer">Шукати на YouTube <span>↗</span></a>
                </article>
                <article className={`networkSearchCard network-pinterest ${selectedPlatforms.includes("pinterest") ? "selected" : ""}`}>
                  <div className="networkSearchTop"><PlatformBadge id="pinterest" /><span><b>Pinterest</b><small>Піни, ідеї та відео</small></span></div>
                  <button className="networkSourceToggle" onClick={() => togglePlatform("pinterest")}>{selectedPlatforms.includes("pinterest") ? "✓ У моїх джерелах" : "+ Додати до джерел"}</button>
                  <a href={pinterestSearchUrl} target="_blank" rel="noopener noreferrer">Шукати у Pinterest <span>↗</span></a>
                </article>
                <article className={`networkSearchCard network-telegram ${selectedPlatforms.includes("telegram") ? "selected" : ""}`}>
                  <div className="networkSearchTop"><PlatformBadge id="telegram" /><span><b>Telegram</b><small>Канали, дописи та відео</small></span></div>
                  <button className="networkSourceToggle" onClick={() => togglePlatform("telegram")}>{selectedPlatforms.includes("telegram") ? "✓ У моїх джерелах" : "+ Додати до джерел"}</button>
                  <a href="tg://chats/search" onClick={() => void copyTelegramTerm(effectiveSearchTerm)}>Скопіювати й відкрити <span>↗</span></a>
                  <a className="networkWebFallback" href="https://web.telegram.org/k/" target="_blank" rel="noopener noreferrer">Відкрити Telegram Web</a>
                </article>
              </div>
              <p className="networkDisclosure">Після переходу діють правила відповідної платформи; вона може показувати власну рекламу або попросити увійти.</p>
            </section>
          </section>
        )}

        {view === "saved" && (
          <section className="secondaryView">
            <header><span className="feedDate">Ваш вибір</span><h1>Збережене</h1><p>Матеріали, до яких ви вирішили повернутися самі.</p></header>
            {savedItems.length ? <div className="savedList">{savedItems.map((item) => <article key={item.id}><ConcealedPreview item={item} onOpen={() => setOpenId(item.id)} compact /><div><span>{item.topic} · {item.duration}</span><h2>{item.title}</h2><p>{item.author}</p><button onClick={() => setOpenId(item.id)}>Розкрити <span>→</span></button><button onClick={() => toggleSaved(item.id)}>Прибрати</button></div></article>)}</div> : <div className="emptyState compactEmpty"><span>◇</span><h2>Тут поки порожньо</h2><p>Зберігайте лише те, до чого справді хочете повернутися самі.</p><button className="primaryButton" onClick={() => setView("feed")}>Повернутися до Стрічки</button></div>}
          </section>
        )}

        {view === "settings" && (
          <section className="secondaryView settingsView">
            <header><span className="feedDate">Ваші правила</span><h1>Налаштування</h1><p>Стрічка змінюється лише тоді, коли ви змінюєте ці межі.</p></header>
            <div className="settingsSection"><div><h2>Джерела</h2><p>YouTube, Pinterest і Telegram змішуються в одній вертикальній Стрічці. Сам вміст лишається прихованим.</p></div><div className="settingsPlatforms">{platforms.map((item) => <button key={item.id} className={selectedPlatforms.includes(item.id) ? "active" : ""} disabled={!item.available} onClick={() => togglePlatform(item.id)}><PlatformBadge id={item.id} small /><span>{item.name}</span><i>{item.available ? (selectedPlatforms.includes(item.id) ? "У Стрічці" : "Вимкнено") : "Потребує API"}</i></button>)}</div></div>
            <div className="settingsSection"><div><h2>Теми</h2><p>Виберіть, чому саме приділяти увагу.</p></div><div className="topicChips settingsTopics">{topicOptions.map((topic) => <button key={topic} className={selectedTopics.includes(topic) ? "active" : ""} onClick={() => toggleTopic(topic)}><span>{selectedTopics.includes(topic) ? "✓" : "+"}</span>{topic}</button>)}{selectedTopics.filter((topic) => !topicOptions.includes(topic)).map((topic) => <button key={topic} className="active" onClick={() => toggleTopic(topic)}><span>✓</span>{topic}</button>)}</div></div>
            <div className="settingsSection"><div><h2>Межа уваги</h2><p>Добірка не перевищить цей час і завершиться без автопродовження.</p></div><div className="inlineTimes">{[10, 20, 30].map((time) => <button key={time} className={dailyLimit === time ? "active" : ""} onClick={() => setDailyLimit(time)}>{time} хв</button>)}</div></div>
            {!isStandalone && <div className="settingsSection installSettings"><div><h2>Встановити на телефон</h2><p>Додайте Стрічку на головний екран — вона відкриватиметься як окремий застосунок.</p></div><button className="primaryButton" onClick={requestInstall}>{installPrompt ? "Встановити" : "Показати інструкцію"}</button></div>}
            <div className="settingsSection aboutSettings"><div><h2>Про цю версію</h2><p>GitHub-версія працює без авторизації та містить {catalog.length} матеріали з YouTube, Pinterest і Telegram. Зовнішні прев’ю не завантажуються: вміст відкривається лише після вашої дії. Instagram, TikTok і Facebook потребуватимуть дозволів та API.</p></div><button className="dangerText" onClick={resetApp}>Пройти налаштування спочатку</button></div>
          </section>
        )}
      </section>

      <aside className="rightRail">
        <div className="rightRailTop"><span>Чому спокійно</span><i>○</i></div>
        <h3>Ви керуєте відбором</h3>
        <ul><li><span>✓</span>Лише обрані теми</li><li><span>✓</span>Вміст прихований до відкриття</li><li><span>✓</span>Жодного автозапуску</li></ul>
        <div className="ruleCard"><span>Сьогоднішній баланс</span><div><b>35%</b><i><em style={{ width: "35%" }} /></i><small>Здоров’я</small></div><div><b>30%</b><i><em style={{ width: "30%" }} /></i><small>Фінанси</small></div><div><b>20%</b><i><em style={{ width: "20%" }} /></i><small>Історія</small></div><div><b>15%</b><i><em style={{ width: "15%" }} /></i><small>Інше</small></div></div>
        <button className="editRules" onClick={() => setView("settings")}>Змінити правила →</button>
      </aside>

      <nav className="bottomNav" aria-label="Мобільна навігація"><button className={view === "feed" ? "active" : ""} aria-current={view === "feed" ? "page" : undefined} onClick={() => setView("feed")}><span>◉</span>Стрічка</button><button className={view === "search" ? "active" : ""} aria-current={view === "search" ? "page" : undefined} onClick={() => setView("search")}><span>⌕</span>Пошук</button><button className={view === "saved" ? "active" : ""} aria-current={view === "saved" ? "page" : undefined} onClick={() => setView("saved")}><span>◇</span>Збережене</button><button className={view === "settings" ? "active" : ""} aria-current={view === "settings" ? "page" : undefined} onClick={() => setView("settings")}><span>≡</span>Налаштування</button></nav>

      {activeReason && (
        <div className="modalBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setReasonId(null)}>
          <section className="reasonSheet" role="dialog" aria-modal="true" aria-labelledby="reason-title">
            <div className="sheetHandle" /><button className="sheetClose" onClick={() => setReasonId(null)} aria-label="Закрити">×</button>
            <span className="stepKicker">Прозорий відбір</span><h2 id="reason-title">Чому цей матеріал у Стрічці</h2>
            <div className="reasonMaterial"><PlatformBadge id={activeReason.platform} /><span><b>{activeReason.title}</b><small>{activeReason.author} · {activeReason.duration}</small></span></div>
            <ul>{activeReason.why.map((reason) => <li key={reason}><span>✓</span>{reason}</li>)}</ul>
            <div className="reasonActions"><button onClick={() => { setReasonId(null); setToast("Зрозуміло. Показуватимемо більше такого."); }}>Показувати більше такого</button><button onClick={() => hideMaterial(activeReason.id)}>Показувати менше</button><button onClick={() => { setReasonId(null); setToast("Автор більше не з’являтиметься у Стрічці."); }}>Приховати автора</button></div>
          </section>
        </div>
      )}

      {activeMaterial && (
        <div className="viewerOverlay" role="dialog" aria-modal="true" aria-labelledby="viewer-title">
          <header><Brand compact /><span>Режим без відволікань</span><button onClick={() => setOpenId(null)}>Закрити ×</button></header>
          <div className="viewerContent">
            <MaterialMedia key={activeMaterial.id} item={activeMaterial} onTelegramOpen={(term) => void copyTelegramTerm(term)} />
            <div className="viewerMeta"><span>{activeMaterial.topic}</span><p><PlatformBadge id={activeMaterial.platform} small /> {platforms.find((p) => p.id === activeMaterial.platform)?.name} · {activeMaterial.author} · {activeMaterial.duration}</p></div>
            <h2 id="viewer-title">{activeMaterial.title}</h2>
            <p>{activeMaterial.description}</p>
            <button className="primaryButton" onClick={() => { toggleSaved(activeMaterial.id); setOpenId(null); }}>Зберегти на потім</button>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">✓ {toast}</div>}
      {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}
    </main>
  );
}
