import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const outDir = path.join(projectRoot, "out");
const staticDir = path.join(outDir, "_next", "static");
const workerPath = path.join(outDir, "sw.js");

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(absolutePath));
    if (entry.isFile()) files.push(absolutePath);
  }

  return files;
}

const staticFiles = await walk(staticDir);
if (staticFiles.length === 0) {
  throw new Error("Next.js did not export any static assets for the offline app shell.");
}

const optionalShellFiles = [
  "index.html",
  "index.txt",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png",
  "og.png",
];

const shellFiles = [];
for (const relativePath of optionalShellFiles) {
  const absolutePath = path.join(outDir, relativePath);
  try {
    if ((await stat(absolutePath)).isFile()) shellFiles.push(absolutePath);
  } catch {
    // Some Next.js releases do not emit index.txt. The rest of the shell is required by tests.
  }
}

const assetFiles = [...shellFiles, ...staticFiles].sort((left, right) =>
  path.relative(outDir, left).localeCompare(path.relative(outDir, right))
);
const relativeAssets = assetFiles.map((absolutePath) =>
  path.relative(outDir, absolutePath).split(path.sep).join("/")
);

const precache = ["./", ...relativeAssets.map((asset) => `./${asset}`)];
const buildFingerprint = createHash("sha256");
for (let index = 0; index < assetFiles.length; index += 1) {
  buildFingerprint.update(relativeAssets[index]);
  buildFingerprint.update(await readFile(assetFiles[index]));
}
const buildHash = buildFingerprint.digest("hex").slice(0, 12);
const source = await readFile(workerPath, "utf8");

if (!source.includes("__BUILD_HASH__") || !source.includes("/* __PRECACHE_ASSETS__ */ []")) {
  throw new Error("Service worker precache markers are missing.");
}

const generated = source
  .replace("__BUILD_HASH__", buildHash)
  .replace("/* __PRECACHE_ASSETS__ */ []", JSON.stringify(precache, null, 2));

await writeFile(workerPath, generated);
console.log(`Prepared offline shell with ${precache.length} assets (${buildHash}).`);
