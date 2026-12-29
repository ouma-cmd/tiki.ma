/**
 * Normalise un nom de ville ou quartier marocain pour la recherche et le filtrage
 * (ex: "Tanja Balia" <-> "Tanger Balia", accents supprimés, casse ignorée).
 */
export function normalizeLocationText(value) {
  if (!value) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\btanja\b/g, 'tanger')
    .replace(/\btangier\b/g, 'tanger')
    .replace(/\bmarrakesh\b/g, 'marrakech')
    .replace(/\bcasa\b/g, 'casablanca')
    .replace(/[-_·]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesLocationQuery(item, query) {
  const normQuery = normalizeLocationText(query);
  if (!normQuery || normQuery === 'autour de moi') return true;

  const haystack = normalizeLocationText(
    [
      item?.city,
      item?.neighborhood,
      item?.district,
      item?.address,
      item?.location,
      item?.name,
      item?.title,
      item?.type,
    ]
      .filter(Boolean)
      .join(' ')
  );

  if (haystack.includes(normQuery)) return true;
  const tokens = normQuery.split(' ').filter(Boolean);
  return tokens.length > 0 && tokens.every((tok) => haystack.includes(tok));
}
