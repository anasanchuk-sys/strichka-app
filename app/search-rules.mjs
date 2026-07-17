export function normalizeSearchText(value) {
  return String(value ?? "")
    .toLocaleLowerCase("uk-UA")
    .normalize("NFKC")
    .replace(/[’'`ʼ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * @typedef {{ id: number, title: string, author: string, topic: string, description: string, platform?: string, keywords?: readonly string[] }} SearchMaterial
 */

/**
 * @template {SearchMaterial} T
 * @param {readonly T[]} items
 * @param {{ query?: string, topics?: readonly string[], hidden?: readonly number[] }} [options]
 * @returns {T[]}
 */
export function searchCatalog(items, options = {}) {
  const normalizedQuery = normalizeSearchText(options.query);
  const tokens = normalizedQuery ? normalizedQuery.split(/\s+/) : [];
  const allowedTopics = options.topics?.length ? new Set(options.topics) : null;
  const hidden = new Set(options.hidden ?? []);

  return items
    .filter((item) => !hidden.has(item.id) && (!allowedTopics || allowedTopics.has(item.topic)))
    .map((item, index) => {
      const title = normalizeSearchText(item.title);
      const author = normalizeSearchText(item.author);
      const topic = normalizeSearchText(item.topic);
      const platform = normalizeSearchText(item.platform);
      const description = normalizeSearchText(item.description);
      const keywords = normalizeSearchText(item.keywords?.join(" "));
      const haystack = `${title} ${author} ${topic} ${platform} ${description} ${keywords}`;

      if (tokens.some((token) => !haystack.includes(token))) return null;

      let score = 0;
      if (normalizedQuery && title.includes(normalizedQuery)) score += 90;
      if (normalizedQuery && topic.includes(normalizedQuery)) score += 55;
      if (normalizedQuery && author.includes(normalizedQuery)) score += 35;
      if (normalizedQuery && platform.includes(normalizedQuery)) score += 30;
      for (const token of tokens) {
        if (title.includes(token)) score += 24;
        if (topic.includes(token)) score += 16;
        if (author.includes(token)) score += 12;
        if (platform.includes(token)) score += 10;
        if (keywords.includes(token)) score += 9;
        if (description.includes(token)) score += 4;
      }

      return { item, index, score };
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map((entry) => entry.item);
}
