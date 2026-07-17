"use client";

import { useEffect, useMemo, useState } from "react";

type PlatformId = "youtube" | "instagram" | "tiktok" | "facebook";
type ViewId = "feed" | "saved" | "settings";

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
  why: string[];
};

const platforms: Array<{
  id: PlatformId;
  name: string;
  letter: string;
  note: string;
}> = [
  { id: "youtube", name: "YouTube", letter: "Y", note: "Канали та плейлисти" },
  { id: "instagram", name: "Instagram", letter: "I", note: "Профілі та дописи" },
  { id: "tiktok", name: "TikTok", letter: "T", note: "Автори та короткі відео" },
  { id: "facebook", name: "Facebook", letter: "F", note: "Сторінки та дописи" },
];

const topicOptions = [
  "Здоров’я без міфів",
  "Особисті фінанси",
  "Українська історія",
  "Фотографія",
  "Англійська мова",
  "Наука",
];

const formatOptions = ["Короткі відео", "Довгі відео", "Дописи", "Статті й посилання"];

const catalog: Material[] = [
  {
    id: 1,
    platform: "youtube",
    author: "Лабораторія сну",
    topic: "Здоров’я без міфів",
    title: "Чому ранкове світло допомагає засинати ввечері",
    description: "Лікар пояснює зв’язок між світлом і циркадними ритмами — без добавок і швидких рішень.",
    minutes: 7,
    duration: "7 хв",
    format: "Відео",
    palette: "sage",
    mark: "07",
    why: [
      "Відповідає вашій темі «Здоров’я без міфів».",
      "Автор є серед обраних джерел на YouTube.",
      "Ознак рекламної інтеграції не виявлено.",
    ],
  },
  {
    id: 2,
    platform: "instagram",
    author: "Гроші простими словами",
    topic: "Особисті фінанси",
    title: "Три запитання перед незапланованою покупкою",
    description: "Практична пауза перед оплатою — без промокодів, терміновості й продажів.",
    minutes: 1,
    duration: "48 с",
    format: "Коротке відео",
    palette: "clay",
    mark: "03",
    why: [
      "Збігається з темою «Особисті фінанси».",
      "Тривалість відповідає вашому денному ліміту.",
      "Матеріал не містить партнерських посилань.",
    ],
  },
  {
    id: 3,
    platform: "tiktok",
    author: "Київ. Історія наживо",
    topic: "Українська історія",
    title: "Як Поділ змінився після пожежі 1811 року",
    description: "Мапа, архівні зображення й короткий коментар історика про нову сітку вулиць.",
    minutes: 2,
    duration: "1 хв 12 с",
    format: "Коротке відео",
    palette: "blue",
    mark: "1811",
    why: [
      "Ви обрали тему «Українська історія».",
      "Автор публікує матеріали з посиланнями на джерела.",
      "Цього автора ще не було у сьогоднішній добірці.",
    ],
  },
  {
    id: 4,
    platform: "facebook",
    author: "Світло і кадр",
    topic: "Фотографія",
    title: "Світло з одного вікна: розбір домашнього портрета",
    description: "Автор показує схему світла та пояснює налаштування камери на одному прикладі.",
    minutes: 5,
    duration: "5 хв читання",
    format: "Стаття",
    palette: "plum",
    mark: "f/4",
    why: [
      "Матеріал відповідає темі «Фотографія».",
      "Це практичний розбір, а не огляд техніки.",
      "У дописі немає рекламних позначок чи магазинних посилань.",
    ],
  },
  {
    id: 5,
    platform: "instagram",
    author: "English in context",
    topic: "Англійська мова",
    title: "П’ять природних способів сказати «я не впевнений»",
    description: "Короткі фрази з живими прикладами для робочої розмови, без тесту наприкінці.",
    minutes: 2,
    duration: "1 хв 35 с",
    format: "Коротке відео",
    palette: "amber",
    mark: "5×",
    why: [
      "Збігається з темою «Англійська мова».",
      "Формат зручний для короткої паузи.",
      "Автор є у вашому списку довірених джерел.",
    ],
  },
  {
    id: 6,
    platform: "youtube",
    author: "Куншт",
    topic: "Наука",
    title: "Що насправді бачить телескоп James Webb",
    description: "Як із сигналів та довжин хвиль складаються зображення далекого Всесвіту.",
    minutes: 4,
    duration: "4 хв 10 с",
    format: "Відео",
    palette: "night",
    mark: "∞",
    why: [
      "Відповідає вашій темі «Наука».",
      "Відео спирається на першоджерела й пояснює метод.",
      "Тема урізноманітнює сьогоднішню добірку.",
    ],
  },
  {
    id: 7,
    platform: "facebook",
    author: "Сімейний бюджет",
    topic: "Особисті фінанси",
    title: "Резервний фонд: як визначити свою суму без універсальних правил",
    description: "Три сценарії витрат і проста таблиця для власного розрахунку.",
    minutes: 6,
    duration: "6 хв читання",
    format: "Стаття",
    palette: "moss",
    mark: "3–6",
    why: [
      "Продовжує вашу тему «Особисті фінанси».",
      "Автор не пропонує фінансових продуктів.",
      "Матеріал збережено у вашому джерелі Facebook.",
    ],
  },
  {
    id: 8,
    platform: "tiktok",
    author: "Мислити повільніше",
    topic: "Наука",
    title: "Чому одна яскрава історія переконує сильніше за статистику",
    description: "Хвилинний приклад когнітивного викривлення та спосіб помітити його в новинах.",
    minutes: 1,
    duration: "55 с",
    format: "Коротке відео",
    palette: "rose",
    mark: "1≠100",
    why: [
      "Матеріал відповідає темі «Наука».",
      "Автор пояснює поняття без сенсаційної подачі.",
      "Короткий формат заповнює залишок вашої сесії.",
    ],
  },
];

const storageKey = "strichka:v1";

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

function MaterialArtwork({ item }: { item: Material }) {
  return (
    <div className={`artwork artwork-${item.palette}`} aria-hidden="true">
      <span className="artworkGrid" />
      <span className="artworkMark">{item.mark}</span>
      <span className="artworkTopic">{item.topic}</span>
      <span className="playDot">▶</span>
    </div>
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
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>(["youtube", "instagram"]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([
    "Здоров’я без міфів",
    "Особисті фінанси",
    "Українська історія",
  ]);
  const [selectedFormats, setSelectedFormats] = useState<string[]>(["Короткі відео", "Довгі відео", "Статті й посилання"]);
  const [dailyLimit, setDailyLimit] = useState(20);
  const [customTopic, setCustomTopic] = useState("");
  const [view, setView] = useState<ViewId>("feed");
  const [saved, setSaved] = useState<number[]>([]);
  const [hidden, setHidden] = useState<number[]>([]);
  const [reasonId, setReasonId] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [sessionIndex, setSessionIndex] = useState<number | null>(null);
  const [usedMinutes, setUsedMinutes] = useState(0);
  const [hardStop, setHardStop] = useState(true);
  const [toast, setToast] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [todayLabel, setTodayLabel] = useState("Сьогодні");

  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const value = JSON.parse(raw);
          if (value.onboarded === true) setStage(6);
          if (Array.isArray(value.platforms)) setSelectedPlatforms(value.platforms);
          if (Array.isArray(value.topics)) setSelectedTopics(value.topics);
          if (Array.isArray(value.formats)) setSelectedFormats(value.formats);
          if ([10, 20, 30].includes(value.dailyLimit)) setDailyLimit(value.dailyLimit);
          if (Array.isArray(value.saved)) setSaved(value.saved);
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
        onboarded: true,
        platforms: selectedPlatforms,
        topics: selectedTopics,
        formats: selectedFormats,
        dailyLimit,
        saved,
      }));
    } catch {
      // Device-local persistence is a convenience, not a requirement.
    }
  }, [hydrated, stage, selectedPlatforms, selectedTopics, selectedFormats, dailyLimit, saved]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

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
    });

    if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "localhost")) {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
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
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const eligible = useMemo(() => catalog.filter((item) =>
    selectedPlatforms.includes(item.platform) &&
    selectedTopics.includes(item.topic) &&
    !hidden.includes(item.id)
  ), [selectedPlatforms, selectedTopics, hidden]);

  const feed = useMemo(() => {
    let total = 0;
    const result: Material[] = [];
    for (const item of eligible) {
      if (total + item.minutes <= dailyLimit || result.length < 2) {
        result.push(item);
        total += item.minutes;
      }
    }
    return result;
  }, [eligible, dailyLimit]);

  const totalMinutes = feed.reduce((sum, item) => sum + item.minutes, 0);
  const activeReason = catalog.find((item) => item.id === reasonId) ?? null;
  const activeMaterial = catalog.find((item) => item.id === openId) ?? null;
  const sessionItem = sessionIndex !== null && sessionIndex < feed.length ? feed[sessionIndex] : null;

  function togglePlatform(id: PlatformId) {
    setSelectedPlatforms((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleTopic(topic: string) {
    setSelectedTopics((current) => current.includes(topic) ? current.filter((item) => item !== topic) : [...current, topic]);
  }

  function toggleFormat(format: string) {
    setSelectedFormats((current) => current.includes(format) ? current.filter((item) => item !== format) : [...current, format]);
  }

  function addCustomTopic() {
    const topic = customTopic.trim();
    if (!topic || selectedTopics.includes(topic) || selectedTopics.length >= 7) return;
    setSelectedTopics((current) => [...current, topic]);
    setCustomTopic("");
  }

  function showDemo() {
    setSelectedPlatforms(platforms.map((item) => item.id));
    setSelectedTopics(topicOptions.slice(0, 5));
    setStage(6);
  }

  function finishSetup() {
    setStage(6);
  }

  function resetApp() {
    try { window.localStorage.removeItem(storageKey); } catch {}
    setStage(0);
    setView("feed");
    setSelectedPlatforms(["youtube", "instagram"]);
    setSelectedTopics(topicOptions.slice(0, 3));
    setSelectedFormats(["Короткі відео", "Довгі відео", "Статті й посилання"]);
    setDailyLimit(20);
    setSaved([]);
    setHidden([]);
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
            <p>Стрічка відбирає матеріали з YouTube, Instagram, TikTok і Facebook за темами, яким ви самі хочете приділяти час.</p>
            <div className="promiseRow">
              <span>Без реклами</span><i />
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
            <div className="previewTop"><span>Ваша добірка</span><b>20 хв</b></div>
            <div className="previewDate">Сьогодні · 5 матеріалів</div>
            <div className="previewRibbon" aria-hidden="true">
              <span className="ribbonLine" />
              <div><i>1</i><p><b>Почати з важливого</b><small>7 хв · здоров’я</small></p></div>
              <div><i>2</i><p><b>Одна корисна ідея</b><small>2 хв · фінанси</small></p></div>
              <div><i>3</i><p><b>Поглянути ширше</b><small>6 хв · історія</small></p></div>
              <div><i>✓</i><p><b>На сьогодні все</b><small>Решту часу залишаємо вам</small></p></div>
            </div>
            <div className="previewPlatforms">
              {platforms.map((item) => <PlatformBadge key={item.id} id={item.id} />)}
              <span>4 джерела під вашим контролем</span>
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
                    <label key={item.id} className={checked ? "selected" : ""}>
                      <input type="checkbox" checked={checked} onChange={() => togglePlatform(item.id)} />
                      <PlatformBadge id={item.id} />
                      <span><b>{item.name}</b><small>{item.note}</small></span>
                      <i>{checked ? "Підключено" : "Підключити"}</i>
                    </label>
                  );
                })}
              </fieldset>
              <div className="privacyNote"><span>○</span><p><b>Лише для вашої добірки</b><small>У робочій версії підключення потребуватиме дозволу кожної платформи.</small></p></div>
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
              <div className="filterPromise"><i>✓</i><span><b>Чисті матеріали</b><small>Рекламні інтеграції, повтори та клікбейт не входять у добірку.</small></span></div>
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
              <div className="dayPreview"><div className="miniRing" style={{ "--ring": `${Math.min(dailyLimit / 30 * 100, 100)}%` } as React.CSSProperties}><span>{dailyLimit}</span></div><p><b>Одна завершена добірка на день</b><small>Орієнтовно {dailyLimit <= 10 ? "3–4" : dailyLimit <= 20 ? "5–7" : "8–10"} матеріалів. Без автопродовження.</small></p></div>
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
                <div><span>Час на день</span><b>{dailyLimit} хв</b><small>Жорстка зупинка увімкнена</small></div>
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
          <button className={view === "feed" ? "active" : ""} onClick={() => setView("feed")}><span>◉</span>Стрічка</button>
          <button className={view === "saved" ? "active" : ""} onClick={() => setView("saved")}><span>◇</span>Збережене {saved.length > 0 && <i>{saved.length}</i>}</button>
          <button className={view === "settings" ? "active" : ""} onClick={() => setView("settings")}><span>≡</span>Налаштування</button>
        </nav>
        <div className="attentionCard">
          <div className="attentionTop"><span>Межа уваги</span><b>{Math.max(dailyLimit - usedMinutes, 0)} хв</b></div>
          <div className="attentionBar"><i style={{ width: `${Math.min(usedMinutes / dailyLimit * 100, 100)}%` }} /></div>
          <small>{usedMinutes ? `Використано ${usedMinutes} хв сьогодні` : "Ще не починали сьогодні"}</small>
        </div>
        <div className="sideBottom"><span className="statusDot" /> Усе працює спокійно</div>
      </aside>

      <section className="appMain">
        <header className="mobileAppHeader"><Brand compact /><button onClick={() => setView("settings")} aria-label="Відкрити налаштування">•••</button></header>
        {view === "feed" && (
          <>
            <header className="feedHeader">
              <div><div className="feedDate">{todayLabel}</div><h1>Сьогодні у Стрічці</h1><p>{feed.length ? `${feed.length} матеріалів · приблизно ${totalMinutes} хв` : "Добірка відповідає лише вашим правилам"}</p></div>
              <div className="sourceStack" aria-label={`${selectedPlatforms.length} підключених джерела`}>
                {selectedPlatforms.map((id) => <PlatformBadge key={id} id={id} small />)}<span>{selectedPlatforms.length}</span>
              </div>
            </header>

            {feed.length > 0 ? (
              <>
                <section className="sessionBanner">
                  <div className="timeRing" style={{ "--ring": `${Math.min(totalMinutes / dailyLimit * 100, 100)}%` } as React.CSSProperties}><span><b>{totalMinutes}</b><small>хв</small></span></div>
                  <div><span className="eyebrow">Ваша добірка готова</span><h2>Один спокійний підхід</h2><p>Матеріали вже відібрані. Стрічка має чіткий кінець.</p></div>
                  <button className="primaryButton" onClick={() => setSessionIndex(0)}>Почати <span>→</span></button>
                </section>

                <div className="feedFilters"><button className="active">Усе</button><button>До 2 хв</button><button>Відео</button><button>Тексти</button></div>

                <section className="materialFeed" aria-live="polite">
                  <span className="feedRibbon" aria-hidden="true" />
                  {feed.map((item, index) => (
                    <article className="materialCard" key={item.id} style={{ "--delay": `${index * 45}ms` } as React.CSSProperties}>
                      <MaterialArtwork item={item} />
                      <div className="materialBody">
                        <div className="topicLabel">{item.topic}</div>
                        <div className="materialMeta"><PlatformBadge id={item.platform} small /><span>{platforms.find((p) => p.id === item.platform)?.name}</span><i /> <span>{item.author}</span><i /> <span>{item.duration}</span></div>
                        <h2>{item.title}</h2>
                        <p>{item.description}</p>
                        <button className="whyButton" onClick={() => setReasonId(item.id)}>◎ Чому це тут?</button>
                        <div className="cardActions">
                          <button className="openButton" onClick={() => setOpenId(item.id)}>Відкрити матеріал <span>↗</span></button>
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
                    <button onClick={() => setView("saved")}>Переглянути збережене</button>
                  </div>
                </section>
              </>
            ) : (
              <section className="emptyState"><span className="endLoop"><i /><i /></span><h2>Сьогодні нічого зайвого</h2><p>Нових матеріалів, які відповідають вашим темам і джерелам, немає. Ми не підмішуватимемо випадкове.</p><button className="primaryButton" onClick={() => setView("settings")}>Перевірити налаштування</button></section>
            )}
          </>
        )}

        {view === "saved" && (
          <section className="secondaryView">
            <header><span className="feedDate">Ваш вибір</span><h1>Збережене</h1><p>Матеріали, до яких ви вирішили повернутися самі.</p></header>
            {savedItems.length ? <div className="savedList">{savedItems.map((item) => <article key={item.id}><MaterialArtwork item={item} /><div><span>{item.topic} · {item.duration}</span><h2>{item.title}</h2><p>{item.author}</p><button onClick={() => setOpenId(item.id)}>Відкрити <span>↗</span></button><button onClick={() => toggleSaved(item.id)}>Прибрати</button></div></article>)}</div> : <div className="emptyState compactEmpty"><span>◇</span><h2>Тут поки порожньо</h2><p>Зберігайте лише те, до чого справді хочете повернутися.</p><button className="primaryButton" onClick={() => setView("feed")}>Повернутися до Стрічки</button></div>}
          </section>
        )}

        {view === "settings" && (
          <section className="secondaryView settingsView">
            <header><span className="feedDate">Ваші правила</span><h1>Налаштування</h1><p>Стрічка змінюється лише тоді, коли ви змінюєте ці межі.</p></header>
            <div className="settingsSection"><div><h2>Джерела</h2><p>Оберіть мережі, з яких формувати добірку.</p></div><div className="settingsPlatforms">{platforms.map((item) => <button key={item.id} className={selectedPlatforms.includes(item.id) ? "active" : ""} onClick={() => togglePlatform(item.id)}><PlatformBadge id={item.id} small /><span>{item.name}</span><i>{selectedPlatforms.includes(item.id) ? "Увімкнено" : "Вимкнено"}</i></button>)}</div></div>
            <div className="settingsSection"><div><h2>Теми</h2><p>Виберіть, чому саме приділяти увагу.</p></div><div className="topicChips settingsTopics">{topicOptions.map((topic) => <button key={topic} className={selectedTopics.includes(topic) ? "active" : ""} onClick={() => toggleTopic(topic)}><span>{selectedTopics.includes(topic) ? "✓" : "+"}</span>{topic}</button>)}</div></div>
            <div className="settingsSection"><div><h2>Межа уваги</h2><p>Добірка не перевищить цей час.</p></div><div className="inlineTimes">{[10, 20, 30].map((time) => <button key={time} className={dailyLimit === time ? "active" : ""} onClick={() => setDailyLimit(time)}>{time} хв</button>)}</div><label className="toggleRow"><span><b>Жорстка зупинка</b><small>Не продовжувати добірку автоматично</small></span><input type="checkbox" checked={hardStop} onChange={() => setHardStop((current) => !current)} /><i /></label></div>
            {!isStandalone && <div className="settingsSection installSettings"><div><h2>Встановити на телефон</h2><p>Додайте Стрічку на головний екран — вона відкриватиметься як окремий застосунок.</p></div><button className="primaryButton" onClick={requestInstall}>{installPrompt ? "Встановити" : "Показати інструкцію"}</button></div>}
            <div className="settingsSection aboutSettings"><div><h2>Про цю версію</h2><p>GitHub-версія працює без авторизації. Підключення мереж зараз демонстраційне; реальна версія потребуватиме дозволів і API кожної платформи.</p></div><button className="dangerText" onClick={resetApp}>Пройти налаштування спочатку</button></div>
          </section>
        )}
      </section>

      <aside className="rightRail">
        <div className="rightRailTop"><span>Чому спокійно</span><i>○</i></div>
        <h3>Ви керуєте відбором</h3>
        <ul><li><span>✓</span>Лише обрані теми</li><li><span>✓</span>Без рекламних інтеграцій</li><li><span>✓</span>Жодного нескінченного скролу</li></ul>
        <div className="ruleCard"><span>Сьогоднішній баланс</span><div><b>35%</b><i><em style={{ width: "35%" }} /></i><small>Здоров’я</small></div><div><b>30%</b><i><em style={{ width: "30%" }} /></i><small>Фінанси</small></div><div><b>20%</b><i><em style={{ width: "20%" }} /></i><small>Історія</small></div><div><b>15%</b><i><em style={{ width: "15%" }} /></i><small>Інше</small></div></div>
        <button className="editRules" onClick={() => setView("settings")}>Змінити правила →</button>
      </aside>

      <nav className="bottomNav" aria-label="Мобільна навігація"><button className={view === "feed" ? "active" : ""} onClick={() => setView("feed")}><span>◉</span>Стрічка</button><button className={view === "saved" ? "active" : ""} onClick={() => setView("saved")}><span>◇</span>Збережене</button><button className={view === "settings" ? "active" : ""} onClick={() => setView("settings")}><span>≡</span>Налаштування</button></nav>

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
          <div className="viewerContent"><MaterialArtwork item={activeMaterial} /><div className="viewerMeta"><span>{activeMaterial.topic}</span><p><PlatformBadge id={activeMaterial.platform} small /> {platforms.find((p) => p.id === activeMaterial.platform)?.name} · {activeMaterial.author} · {activeMaterial.duration}</p></div><h2 id="viewer-title">{activeMaterial.title}</h2><p>{activeMaterial.description}</p><div className="viewerDemoNote"><span>◎</span><div><b>У повній версії тут відкриється оригінал</b><small>Без сусідніх рекомендацій, реклами й автопродовження. Прототип показує сам режим перегляду.</small></div></div><button className="primaryButton" onClick={() => { toggleSaved(activeMaterial.id); setOpenId(null); }}>Зберегти на потім</button></div>
        </div>
      )}

      {sessionIndex !== null && (
        <div className="sessionOverlay" role="dialog" aria-modal="true" aria-label="Сесія Стрічки">
          <header><Brand compact /><div className="sessionProgress"><span>Сесія · {Math.min(sessionIndex + 1, feed.length)} із {feed.length}</span><i><em style={{ width: `${Math.min((sessionIndex + 1) / feed.length * 100, 100)}%` }} /></i></div><button onClick={() => setSessionIndex(null)}>Завершити</button></header>
          {sessionItem ? <div className="sessionContent"><div className="sessionCounter"><span>Зараз</span><b>{sessionItem.duration}</b></div><MaterialArtwork item={sessionItem} /><div className="viewerMeta"><span>{sessionItem.topic}</span><p><PlatformBadge id={sessionItem.platform} small /> {sessionItem.author}</p></div><h2>{sessionItem.title}</h2><p>{sessionItem.description}</p><div className="sessionPause">Наступний матеріал не запуститься сам.</div><div className="sessionControls"><button disabled={sessionIndex === 0} onClick={() => setSessionIndex((current) => Math.max((current ?? 0) - 1, 0))}>← Назад</button><button className="primaryButton" onClick={() => setSessionIndex((current) => (current ?? 0) + 1)}>Матеріал переглянуто <span>→</span></button></div></div> : <div className="sessionDone"><span className="endLoop"><i /><i /></span><div className="stepKicker">Сесію завершено</div><h2>На сьогодні достатньо</h2><p>{feed.length} матеріалів · {totalMinutes} хвилин уваги до важливого.</p><div className="doneTopics">{Array.from(new Set(feed.map((item) => item.topic))).slice(0, 3).map((topic) => <span key={topic}>{topic}</span>)}</div><button className="primaryButton" onClick={() => { setUsedMinutes(totalMinutes); setSessionIndex(null); }}>Закрити Стрічку</button><small>Решту часу залишаємо вам.</small></div>}
        </div>
      )}

      {toast && <div className="toast" role="status">✓ {toast}</div>}
      {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}
    </main>
  );
}
