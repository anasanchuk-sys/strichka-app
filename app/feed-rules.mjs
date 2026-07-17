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
      matchesSelectedTopic(item, rules.selectedTopics) &&
      rules.selectedFormats.includes(formatSelection[item.format]) &&
      !rules.hidden.includes(item.id)
    );
  });

  const ordered = rules.rotationKey ? rotateByTopic(eligible, rules.selectedTopics, rules.rotationKey) : eligible;
  const result = [];
  let totalMinutes = 0;

  for (const item of ordered) {
    if (totalMinutes + item.minutes > rules.dailyLimit) continue;

    result.push(item);
    totalMinutes += item.minutes;
  }

  return result;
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
