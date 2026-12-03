import { AGE_GROUPS, TIME_ZONE } from './constants.js';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Parses "YYYY-MM-DD" into { year, month, day }, or returns null if it is not a real calendar date. */
export function parseISODate(value) {
  if (typeof value !== 'string') return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;

  const [year, month, day] = match.slice(1).map(Number);
  // Round-trip through Date to reject impossible dates such as 2023-02-30.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** The current date in Philippine time, as "YYYY-MM-DD". */
export function todayISO(now = new Date()) {
  const parts = Object.fromEntries(
    dateFormatter.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * Age in whole years on `today` (both "YYYY-MM-DD").
 * Returns null for invalid dates or a birthdate after `today`.
 */
export function calculateAge(birthdate, today = todayISO()) {
  const birth = parseISODate(birthdate);
  const now = parseISODate(today);
  if (!birth || !now) return null;

  let age = now.year - birth.year;
  const birthdayNotYetReached =
    now.month < birth.month || (now.month === birth.month && now.day < birth.day);
  if (birthdayNotYetReached) age -= 1;

  return age >= 0 ? age : null;
}

/** Dashboard age bracket label for an age, e.g. 34 → "30–44". */
export function ageGroup(age) {
  if (!Number.isInteger(age) || age < 0) return null;
  return AGE_GROUPS.find((group) => age >= group.min && age <= group.max).label;
}
