const formatSelection = Object.freeze({
  "Коротке відео": "Короткі відео",
  "Відео": "Довгі відео",
  "Дописи": "Дописи",
  "Стаття": "Статті й посилання",
});

/**
 * @typedef {{ id: number, platform: string, topic: string, format: keyof typeof formatSelection, minutes: number }} FeedMaterial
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
 * }} rules
 * @returns {T[]}
 */
export function buildDailyFeed(items, rules) {
  const result = [];
  let totalMinutes = 0;

  for (const item of items) {
    const matchesRules =
      rules.selectedPlatforms.includes(item.platform) &&
      rules.selectedTopics.includes(item.topic) &&
      rules.selectedFormats.includes(formatSelection[item.format]) &&
      !rules.hidden.includes(item.id);

    if (!matchesRules || totalMinutes + item.minutes > rules.dailyLimit) continue;

    result.push(item);
    totalMinutes += item.minutes;
  }

  return result;
}
