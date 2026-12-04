/** Highest number among the ids that start with `prefix`, e.g. 7 for ['R-0001', 'R-0007']; 0 if none. */
function highestNumber(ids, prefix) {
  return ids.reduce((max, id) => {
    if (typeof id !== 'string' || !id.startsWith(prefix)) return max;
    const number = Number.parseInt(id.slice(prefix.length), 10);
    return Number.isInteger(number) && number > max ? number : max;
  }, 0);
}

/**
 * Next sequential id, e.g. nextId(['R-0001', 'R-0007'], 'R-', 4) → { id: 'R-0008', ... }.
 * `counters` holds the last number handed out per prefix and is saved with the data
 * (data/counters.json), so the id of a deleted record is never handed out again.
 * Existing ids count too, so data saved before the counters existed keeps working.
 * Returns { id, counters } with the counter for `prefix` moved on.
 */
export function nextId(existingIds, prefix, width, counters = {}) {
  const number = Math.max(highestNumber(existingIds, prefix), counters[prefix] ?? 0) + 1;
  return {
    id: `${prefix}${String(number).padStart(width, '0')}`,
    counters: { ...counters, [prefix]: number },
  };
}

/** Records the ids in use in `counters`, so they stay taken after those records are deleted. */
export function rememberIds(counters, prefix, ids) {
  const highest = Math.max(highestNumber(ids, prefix), counters[prefix] ?? 0);
  return highest > 0 ? { ...counters, [prefix]: highest } : counters;
}
