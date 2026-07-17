import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

import { buildDailyFeed } from "../app/feed-rules.mjs";
import { normalizeSearchText, searchCatalog } from "../app/search-rules.mjs";

const root = new URL("../", import.meta.url);

test("exports a GitHub Pages-ready application shell", async () => {
  const html = await readFile(new URL("../out/index.html", import.meta.url), "utf8");

  assert.match(html, /<html[^>]*lang="uk"/i);
  assert.match(html, /Стрічка/);
  assert.match(html, /Менше шуму/);
  assert.match(html, /\/strichka-app\/_next\//);
  assert.match(html, /\/strichka-app\/manifest\.webmanifest/);
  assert.match(html, /https:\/\/anasanchuk-sys\.github\.io\/strichka-app\/og\.png/);
  assert.doesNotMatch(html, /strichka-app\/strichka-app/);
  assert.doesNotMatch(html, /signin-with-chatgpt|codex-preview|Your site is taking shape/i);
});

test("ships installable PWA assets with a subpath-safe scope", async () => {
  const [manifestText, worker] = await Promise.all([
    readFile(new URL("../out/manifest.webmanifest", import.meta.url), "utf8"),
    readFile(new URL("../out/sw.js", import.meta.url), "utf8"),
  ]);
  const manifest = JSON.parse(manifestText);

  assert.equal(manifest.name, "Стрічка");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose.includes("maskable")));
  assert.match(worker, /strichka-pwa-[a-f0-9]{12}/);
  assert.doesNotMatch(worker, /__BUILD_HASH__|__PRECACHE_ASSETS__/);
  assert.match(worker, /\.\/_next\/static\//);
  assert.match(worker, /key\.startsWith\("strichka-pwa-"\)/);
  assert.match(worker, /request\.mode === "navigate"/);

  await Promise.all([
    access(new URL("../out/icon-192.png", import.meta.url)),
    access(new URL("../out/icon-512.png", import.meta.url)),
    access(new URL("../out/apple-touch-icon.png", import.meta.url)),
    access(new URL("../out/.nojekyll", import.meta.url)),
  ]);
});

test("keeps cloud hosting and authentication code out of the public app", async () => {
  await assert.rejects(access(new URL(".openai/hosting.json", root)));
  await assert.rejects(access(new URL("../app/chatgpt-auth.ts", import.meta.url)));
});

test("opens real videos with an embedded player and a safe external fallback", async () => {
  const source = await readFile(new URL("../app/strichka-app.tsx", import.meta.url), "utf8");
  const videoIds = [...source.matchAll(/youtubeId: "([A-Za-z0-9_-]{11})"/g)].map((match) => match[1]);
  const sourceUrls = [...source.matchAll(/sourceUrl: "(https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11}))"/g)];

  assert.equal(videoIds.length, 32);
  assert.equal(new Set(videoIds).size, videoIds.length);
  assert.equal(sourceUrls.length, 8);
  for (const [, sourceUrl, videoId] of sourceUrls) {
    assert.equal(new URL(sourceUrl).hostname, "www.youtube.com");
    assert.ok(videoIds.includes(videoId));
  }

  assert.match(source, /sourceUrl: `https:\/\/www\.youtube\.com\/watch\?v=\$\{entry\.youtubeId\}`/);
  assert.match(source, /https:\/\/www\.youtube-nocookie\.com\/embed\//);
  assert.match(source, /target="_blank" rel="noopener noreferrer"/);
  assert.match(source, /allowFullScreen/);
  assert.match(source, /controllerchange/);
  assert.doesNotMatch(source, /У повній версії тут відкриється оригінал/);
});

test("applies platform, topic, format and time rules without exceeding the daily limit", () => {
  const items = [
    { id: 1, platform: "youtube", topic: "Фінанси", format: "Відео", minutes: 4 },
    { id: 2, platform: "youtube", topic: "Фінанси", format: "Відео", minutes: 21 },
    { id: 3, platform: "youtube", topic: "Фінанси", format: "Стаття", minutes: 5 },
    { id: 4, platform: "instagram", topic: "Фінанси", format: "Стаття", minutes: 1 },
  ];

  const videoFeed = buildDailyFeed(items, {
    selectedPlatforms: ["youtube"],
    selectedTopics: ["Фінанси"],
    selectedFormats: ["Довгі відео"],
    hidden: [],
    dailyLimit: 10,
  });
  assert.deepEqual(videoFeed.map((item) => item.id), [1]);
  assert.ok(videoFeed.reduce((total, item) => total + item.minutes, 0) <= 10);

  const textFeed = buildDailyFeed(items, {
    selectedPlatforms: ["youtube"],
    selectedTopics: ["Фінанси"],
    selectedFormats: ["Статті й посилання"],
    hidden: [],
    dailyLimit: 10,
  });
  assert.deepEqual(textFeed.map((item) => item.id), [3]);
});

test("interleaves selected sources in one deterministic vertical feed", () => {
  const items = [
    { id: 1, platform: "youtube", topic: "Наука", format: "Відео", minutes: 2, title: "Y1" },
    { id: 2, platform: "youtube", topic: "Фінанси", format: "Відео", minutes: 2, title: "Y2" },
    { id: 3, platform: "pinterest", topic: "Наука", format: "Дописи", minutes: 2, title: "P1" },
    { id: 4, platform: "pinterest", topic: "Фінанси", format: "Дописи", minutes: 2, title: "P2" },
    { id: 5, platform: "telegram", topic: "Наука", format: "Дописи", minutes: 2, title: "T1" },
    { id: 6, platform: "telegram", topic: "Фінанси", format: "Дописи", minutes: 2, title: "T2" },
    { id: 7, platform: "instagram", topic: "Наука", format: "Дописи", minutes: 1, title: "I1" },
    { id: 8, platform: "pinterest", topic: "Наука", format: "Дописи", minutes: 0, title: "Search shortcut", feedEligible: false },
  ];
  const rules = {
    selectedPlatforms: ["youtube", "pinterest", "telegram"],
    selectedTopics: ["Наука", "Фінанси"],
    selectedFormats: ["Довгі відео", "Дописи"],
    hidden: [],
    dailyLimit: 12,
    rotationKey: "2026-07-17",
  };

  const first = buildDailyFeed(items, rules);
  const repeated = buildDailyFeed(items, rules);

  assert.deepEqual(first.map((item) => item.platform), ["youtube", "pinterest", "telegram", "youtube", "pinterest", "telegram"]);
  assert.deepEqual(first.map((item) => item.id), repeated.map((item) => item.id));
  assert.ok(first.reduce((total, item) => total + item.minutes, 0) <= rules.dailyLimit);
  assert.ok(first.every((item) => item.platform !== "instagram"));
  assert.ok(first.every((item) => item.feedEligible !== false));
});

test("reserves a fitting item for every active source before filling the time budget", () => {
  const items = [
    { id: 1, platform: "youtube", topic: "Наука", format: "Відео", minutes: 10 },
    { id: 2, platform: "youtube", topic: "Наука", format: "Коротке відео", minutes: 1 },
    { id: 3, platform: "pinterest", topic: "Наука", format: "Дописи", minutes: 2 },
    { id: 4, platform: "telegram", topic: "Наука", format: "Дописи", minutes: 2 },
  ];
  const feed = buildDailyFeed(items, {
    selectedPlatforms: ["youtube", "pinterest", "telegram"],
    selectedTopics: ["Наука"],
    selectedFormats: ["Короткі відео", "Довгі відео", "Дописи"],
    hidden: [],
    dailyLimit: 10,
    rotationKey: "2026-07-17",
  });

  assert.deepEqual(new Set(feed.map((item) => item.platform)), new Set(["youtube", "pinterest", "telegram"]));
  assert.ok(feed.reduce((total, item) => total + item.minutes, 0) <= 10);
});

test("rotates a topic catalog deterministically and matches custom interests", () => {
  const items = [
    { id: 1, platform: "youtube", topic: "Наука", title: "Космос", author: "NASA", description: "Телескоп", keywords: ["астрономія"], format: "Відео", minutes: 3 },
    { id: 2, platform: "youtube", topic: "Наука", title: "Чорні діри", author: "NASA", description: "Гравітація", keywords: ["космос"], format: "Відео", minutes: 3 },
    { id: 3, platform: "youtube", topic: "Фотографія", title: "Нічне небо", author: "Adobe", description: "Камера і зорі", keywords: ["астрофотографія"], format: "Відео", minutes: 3 },
  ];
  const rules = {
    selectedPlatforms: ["youtube"],
    selectedTopics: ["космос"],
    selectedFormats: ["Довгі відео"],
    hidden: [],
    dailyLimit: 6,
    rotationKey: "2026-07-17",
  };

  const first = buildDailyFeed(items, rules);
  const repeated = buildDailyFeed(items, rules);

  assert.deepEqual(first.map((item) => item.id), repeated.map((item) => item.id));
  assert.equal(first.length, 2);
  assert.ok(first.every((item) => [1, 2].includes(item.id)));
  assert.ok(first.reduce((total, item) => total + item.minutes, 0) <= rules.dailyLimit);
});

test("searches the catalog by Ukrainian text, author, topic and keywords", () => {
  const items = [
    { id: 1, title: "Як працює пам’ять", author: "TED-Ed", topic: "Наука", description: "Пояснення мозку", keywords: ["нейрони"] },
    { id: 2, title: "Бюджет 50/30/20", author: "Khan Academy", topic: "Особисті фінанси", description: "План витрат", keywords: ["гроші", "заощадження"] },
    { id: 3, title: "Історія Києва", author: "Локальна історія", topic: "Українська історія", description: "Міста України", keywords: ["поділ", "Київ"] },
  ];

  assert.equal(normalizeSearchText("  ПАМ’ЯТЬ! "), "память");
  assert.deepEqual(searchCatalog(items, { query: "нейрони" }).map((item) => item.id), [1]);
  assert.deepEqual(searchCatalog(items, { query: "khan бюджет" }).map((item) => item.id), [2]);
  assert.deepEqual(searchCatalog(items, { query: "Київ", topics: ["Українська історія"] }).map((item) => item.id), [3]);
  assert.deepEqual(searchCatalog(items, { query: "бюджет", hidden: [2] }), []);

  const socialItems = [
    { id: 4, platform: "pinterest", title: "Схеми світла", author: "Adobe", topic: "Фотографія", description: "Публічна дошка", keywords: [] },
    { id: 5, platform: "telegram", title: "Фінансова грамотність", author: "НБУ", topic: "Фінанси", description: "Публічний допис", keywords: [] },
  ];
  assert.deepEqual(searchCatalog(socialItems, { query: "telegram" }).map((item) => item.id), [5]);
});

test("renders the finite library and cross-network search in the application source", async () => {
  const source = await readFile(new URL("../app/strichka-app.tsx", import.meta.url), "utf8");

  assert.match(source, /Бібліотека та пошук/);
  assert.match(source, /role="search"/);
  assert.match(source, /Мої теми/);
  assert.match(source, /Показати ще/);
  assert.match(source, /Пошук у соціальних мережах/);
  assert.match(source, /id: "pinterest"[^\n]+available: true[^\n]+access: "search"/);
  assert.match(source, /id: "telegram"[^\n]+available: true[^\n]+access: "search"/);
  assert.match(source, /https:\/\/www\.pinterest\.com\/search\/pins\/\?q=\$\{encodeURIComponent\(effectiveSearchTerm\)\}/);
  assert.match(source, /href="tg:\/\/chats\/search"/);
  assert.match(source, /navigator\.clipboard\.writeText\(term\)/);
  assert.match(source, /https:\/\/web\.telegram\.org\/k\//);
  assert.match(source, /https:\/\/t\.me\/mozofficial\/2686/);
  assert.match(source, /https:\/\/t\.me\/nbu_ua\/2974/);
  assert.match(source, /https:\/\/t\.me\/uinp_gov\/1335/);
  assert.match(source, /https:\/\/gr\.pinterest\.com\/pin\/142567144445826469\//);
  assert.match(source, /feedEligible: Boolean\(entry\.sourceUrl\)/);
  assert.match(source, /Додати Pinterest і Telegram\?/);
  assert.doesNotMatch(source, /client_secret|access_token|bot_token|api_hash/i);
  assert.match(source, /aria-current=/);

  const feedStart = source.indexOf('<section className="materialFeed"');
  const feedEnd = source.indexOf('<div className="endOfFeed">', feedStart);
  const feedSource = source.slice(feedStart, feedEnd);
  assert.match(feedSource, /<ConcealedPreview/);
  assert.doesNotMatch(feedSource, /<MaterialMedia|<iframe|<img/);
});
