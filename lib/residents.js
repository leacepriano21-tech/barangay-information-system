// Searching, filtering and paging the resident list. Pure functions shared by the pages and the API.
import { CIVIL_STATUSES, MAX_PAGE_SIZE, PAGE_SIZE, PUROKS, SEXES } from './constants.js';

const VOTER_OPTIONS = ['yes', 'no'];

/** Lower-case, strip accents and straighten apostrophes, so "pena" matches "Peña" and "d'souza" matches "D’Souza". */
function normalizeForSearch(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase();
}

/**
 * Turns query-string values into a clean filter object.
 * Unknown or invalid values are dropped rather than rejected, so a bad link still shows a list.
 */
export function parseResidentFilters(params = {}) {
  const get = (key) => {
    const raw = Array.isArray(params[key]) ? params[key][0] : params[key];
    return typeof raw === 'string' ? raw.trim() : '';
  };
  const oneOf = (key, allowed) => (allowed.includes(get(key)) ? get(key) : '');
  const positiveInt = (key) => {
    const number = Number(get(key));
    return Number.isInteger(number) && number > 0 ? number : null;
  };

  return {
    q: get('q').slice(0, 100),
    purok: oneOf('purok', PUROKS),
    sex: oneOf('sex', SEXES),
    civilStatus: oneOf('civilStatus', CIVIL_STATUSES),
    voter: oneOf('voter', VOTER_OPTIONS),
    page: positiveInt('page') ?? 1,
    pageSize: Math.min(positiveInt('pageSize') ?? PAGE_SIZE, MAX_PAGE_SIZE),
  };
}

/** Filters, sorts (by last name, then first name) and pages a list of residents. */
export function queryResidents(residents, filters = {}) {
  const { q = '', purok = '', sex = '', civilStatus = '', voter = '' } = filters;
  const pageSize = filters.pageSize ?? PAGE_SIZE;
  const terms = normalizeForSearch(q).split(' ').filter(Boolean);

  const matches = residents.filter((resident) => {
    if (purok && resident.purok !== purok) return false;
    if (sex && resident.sex !== sex) return false;
    if (civilStatus && resident.civilStatus !== civilStatus) return false;
    if (voter && resident.registeredVoter !== (voter === 'yes')) return false;
    if (terms.length === 0) return true;

    const name = normalizeForSearch(
      [resident.firstName, resident.middleName, resident.lastName, resident.suffix].join(' '),
    );
    return terms.every((term) => name.includes(term));
  });

  matches.sort(
    (a, b) =>
      a.lastName.localeCompare(b.lastName, 'en') || a.firstName.localeCompare(b.firstName, 'en'),
  );

  const total = matches.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, filters.page ?? 1), totalPages);
  const start = (page - 1) * pageSize;

  return { items: matches.slice(start, start + pageSize), total, page, pageSize, totalPages };
}
