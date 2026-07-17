import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

import { buildDailyFeed } from "../app/feed-rules.mjs";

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
  const sourceUrls = [...source.matchAll(/sourceUrl: "(https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11}))"/g)];

  assert.equal(sourceUrls.length, 8);
  for (const [, sourceUrl, videoId] of sourceUrls) {
    assert.equal(new URL(sourceUrl).hostname, "www.youtube.com");
    assert.match(source, new RegExp(`youtubeId: "${videoId}"`));
  }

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
