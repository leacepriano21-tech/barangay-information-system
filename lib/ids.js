/** Next sequential id after the highest existing one, e.g. nextId(['R-0001', 'R-0007'], 'R-', 4) → 'R-0008'. */
export function nextId(existingIds, prefix, width) {
  const highest = existingIds.reduce((max, id) => {
    if (typeof id !== 'string' || !id.startsWith(prefix)) return max;
    const number = Number.parseInt(id.slice(prefix.length), 10);
    return Number.isInteger(number) && number > max ? number : max;
  }, 0);
  return `${prefix}${String(highest + 1).padStart(width, '0')}`;
}
