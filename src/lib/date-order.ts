type DatedItem = { year?: string; dateRange?: string };

const monthNames = [
  ["january", "januari", "jan"], ["february", "februari", "feb"],
  ["march", "maret", "mar"], ["april", "apr"], ["may", "mei"],
  ["june", "juni", "jun"], ["july", "juli", "jul"],
  ["august", "agustus", "aug", "agu", "agt"], ["september", "sep", "sept"],
  ["october", "oktober", "oct", "okt"], ["november", "nov"],
  ["december", "desember", "dec", "des"],
];
const months = new Map(monthNames.flatMap((names, index) => names.map(name => [name, index + 1] as const)));

// Use the end of an event range. Equal dates keep their existing display order.
function dateKey(item: DatedItem) {
  const date = item.dateRange?.trim().toLowerCase() ?? "";
  if (/\b(?:present|ongoing|sekarang|saat ini|masih berlangsung)$/.test(date)) return Number.MAX_SAFE_INTEGER;
  const isoDates = [...date.matchAll(/\b((?:19|20)\d{2})-(\d{2})(?:-(\d{2}))?\b/g)];
  if (isoDates.length) {
    const last = isoDates.at(-1)!;
    return Number(last[1]) * 10000 + Number(last[2]) * 100 + Number(last[3] ?? 0);
  }
  const years = date.match(/\b(?:19|20)\d{2}\b/g) ?? item.year?.match(/\b(?:19|20)\d{2}\b/g);
  const year = Number(years?.at(-1) ?? 0);
  const matchedMonths = (date.match(/[a-z]+/g) ?? []).flatMap(word => months.has(word) ? [months.get(word)!] : []);
  const month = matchedMonths.at(-1) ?? 0;
  return year * 10000 + month * 100;
}

export function newestFirstByDate<T extends DatedItem>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => dateKey(b) - dateKey(a));
}
