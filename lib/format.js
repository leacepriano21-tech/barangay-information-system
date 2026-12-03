import { TIME_ZONE } from './constants.js';

function middleInitial(middleName) {
  return middleName ? `${middleName.charAt(0)}.` : '';
}

/** "Juan A. Dela Cruz Jr." */
export function fullName(person) {
  return [person.firstName, middleInitial(person.middleName), person.lastName, person.suffix]
    .filter(Boolean)
    .join(' ');
}

/** "Dela Cruz, Juan A. Jr." — used in sorted lists. */
export function listName(person) {
  const given = [person.firstName, middleInitial(person.middleName), person.suffix]
    .filter(Boolean)
    .join(' ');
  return `${person.lastName}, ${given}`;
}

const longDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'long', timeZone: 'UTC' });
const mediumDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'UTC' });
const dateTime = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: TIME_ZONE,
});

// Calendar dates ("YYYY-MM-DD") are formatted in UTC so they never shift by a day.
function toUTCDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`);
}

/** "2026-12-03" → "Dec 3, 2026" (or "December 3, 2026" with style "long"). */
export function formatDate(isoDate, style = 'medium') {
  if (!isoDate) return '—';
  return (style === 'long' ? longDate : mediumDate).format(toUTCDate(isoDate));
}

/** ISO timestamp → "Dec 3, 2026, 9:30 AM" in Philippine time. */
export function formatDateTime(timestamp) {
  return dateTime.format(new Date(timestamp));
}

/** 1 → "1st", 2 → "2nd", 11 → "11th", 23 → "23rd" */
export function ordinal(n) {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}

export function yesNo(value) {
  return value ? 'Yes' : 'No';
}
