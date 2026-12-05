export function normalizeSearch(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function searchEntries(entries, query, department) {
  const terms = query.split(' ').filter(Boolean);
  const matches = entries.flatMap(entry => {
    if (department !== 'all' && entry.department !== department) return [];
    if (!terms.length) return [{ entry, score: 0 }];
    const words = entry.text.split(' ');
    if (!terms.every(term => term.length < 3 ? words.some(word => word.startsWith(term)) : entry.text.includes(term))) return [];
    const { title, aliases } = entry;
    const score = title === query ? 5 : aliases.includes(query) ? 4 : title.startsWith(query) ? 3 : title.includes(query) ? 2 : 1;
    return [{ entry, score }];
  });
  return matches.sort((a,b) => b.score - a.score).map(match => match.entry);
}
