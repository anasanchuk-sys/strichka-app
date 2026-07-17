import { normalizeSearchText } from "./search-rules.mjs";

const formatSelection = Object.freeze({
  "Коротке відео": "Короткі відео",
  "Відео": "Довгі відео",
  "Дописи": "Дописи",
  "Стаття": "Статті й посилання",
});

/**
 * @typedef {{
 *   id: number,
 *   platform: string,
 *   topic: string,
 *   format: keyof typeof formatSelection,
 *   minutes: number,
 *   title?: string,
 *   author?: string,
 *   description?: string,
 *   feedEligible?: boolean,
 *   keywords?: readonly string[],
 * }} FeedMaterial
 */

/**
 * @template {FeedMaterial} T
 * @param {readonly T[]} items
 * @param {{
 *   selectedPlatforms: readonly string[],
 *   selectedTopics: readonly string[],
 *   selectedFormats: readonly string[],
 *   hidden: readonly number[],
 *   dailyLimit: number,
 *   rotationKey?: string,
 * }} rules
 * @returns {T[]}
 */
export function buildDailyFeed(items, rules) {
  const eligible = items.filter((item) => {
    return (
      rules.selectedPlatforms.includes(item.platform) &&
      item.feedEligible !== false &&
      matchesSelectedTopic(item, rules.selectedTopics) &&
      rules.selectedFormats.includes(formatSelection[item.format]) &&
      !rules.hidden.includes(item.id)
    );
  });

  const topicOrdered = rules.rotationKey ? rotateByTopic(eligible, rules.selectedTopics, rules.rotationKey) : eligible;
  const ordered = interleaveByPlatform(topicOrdered, rules.selectedPlatforms);
  const result = [];
  const includedIds = new Set();
  let totalMinutes = 0;

  const activePlatforms = rules.selectedPlatforms.filter((platform) => ordered.some((item) => item.platform === platform));
  if (activePlatforms.length > 1) {
    const sourceSeeds = activePlatforms.map((platform) => ordered
      .filter((item) => item.platform === platform)
      .reduce((shortest, item) => !shortest || item.minutes < shortest.minutes ? item : shortest, null));
    const seedMinutes = sourceSeeds.reduce((sum, item) => sum + item.minutes, 0);
    if (seedMinutes <= rules.dailyLimit) {
      for (const item of sourceSeeds) {
        result.push(item);
        includedIds.add(item.id);
        totalMinutes += item.minutes;
      }
    }
  }

  for (const item of ordered) {
    if (includedIds.has(item.id)) continue;
    if (totalMinutes + item.minutes > rules.dailyLimit) continue;

    result.push(item);
    includedIds.add(item.id);
    totalMinutes += item.minutes;
  }

  return result;
}

function interleaveByPlatform(items, platformOrder) {
  if (platformOrder.length < 2) return items;

  const assigned = new Set();
  const groups = platformOrder.map((platform) => {
    const group = items.filter((item) => item.platform === platform);
    group.forEach((item) => assigned.add(item.id));
    return group;
  });
  const remaining = items.filter((item) => !assigned.has(item.id));
  if (remaining.length) groups.push(remaining);

  const ordered = [];
  for (let row = 0; groups.some((group) => row < group.length); row += 1) {
    for (const group of groups) {
      if (group[row]) ordered.push(group[row]);
    }
  }
  return ordered;
}

function matchesSelectedTopic(item, selectedTopics) {
  if (selectedTopics.includes(item.topic)) return true;

  const haystack = normalizeSearchText([
    item.title,
    item.author,
    item.topic,
    item.description,
    ...(item.keywords ?? []),
  ].join(" "));

  return selectedTopics.some((topic) => {
    const tokens = normalizeSearchText(topic).split(/\s+/).filter(Boolean);
    return tokens.length > 0 && tokens.every((token) => haystack.includes(token));
  });
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function rotateByTopic(items, topicOrder, rotationKey) {
  const assigned = new Set();
  const groups = topicOrder.map((topic) => {
    const topicItems = items.filter((item) => !assigned.has(item.id) && matchesSelectedTopic(item, [topic]));
    topicItems.forEach((item) => assigned.add(item.id));
    if (topicItems.length < 2) return topicItems;
    const offset = hashString(`${rotationKey}:${topic}`) % topicItems.length;
    return [...topicItems.slice(offset), ...topicItems.slice(0, offset)];
  });
  const remaining = items.filter((item) => !assigned.has(item.id));
  if (remaining.length) groups.push(remaining);

  const ordered = [];
  for (let row = 0; groups.some((group) => row < group.length); row += 1) {
    for (const group of groups) {
      if (group[row]) ordered.push(group[row]);
    }
  }
  return ordered;
}
