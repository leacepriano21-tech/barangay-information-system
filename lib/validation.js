// Validation shared by the forms (instant feedback) and the API (the check that actually counts).
import { calculateAge, parseISODate, todayISO } from './age.js';
import {
  CERTIFICATE_TYPES,
  CIVIL_STATUSES,
  NEW_HOUSEHOLD,
  PUROKS,
  SEXES,
  SUFFIXES,
} from './constants.js';

// Letters (any script), combining marks, spaces, periods, hyphens and both the straight (')
// and the typographic (’) apostrophe, which phones and word processors insert: "D’Souza".
const NAME_PATTERN = /^\p{L}[\p{L}\p{M} .'’-]*$/u;
const MAX_AGE = 130;

const NAME_FIELDS = [
  { field: 'firstName', label: 'First name', required: true },
  { field: 'middleName', label: 'Middle name', required: false },
  { field: 'lastName', label: 'Last name', required: true },
];

const BOOLEAN_FIELDS = ['isHead', 'registeredVoter', 'pwd', 'fourPs'];

/** Trims and collapses whitespace. Anything that is not a string becomes "". */
function cleanText(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function asObject(input) {
  return input !== null && typeof input === 'object' && !Array.isArray(input) ? input : {};
}

/** Normalises a Philippine mobile number to "09XX-XXX-XXXX", or returns null if it is not one. */
export function normalizeMobileNumber(value) {
  const digits = value.replace(/[\s-]/g, '');
  const local = digits.startsWith('+63') ? `0${digits.slice(3)}` : digits;
  if (!/^09\d{9}$/.test(local)) return null;
  return `${local.slice(0, 4)}-${local.slice(4, 7)}-${local.slice(7)}`;
}

/**
 * Validates and normalises resident form data.
 * Returns { valid, errors: { field: message }, value } where `value` is safe to store.
 */
export function validateResident(input, { householdIds = [], today = todayISO() } = {}) {
  const data = asObject(input);
  const errors = {};

  const value = {
    firstName: cleanText(data.firstName),
    middleName: cleanText(data.middleName),
    lastName: cleanText(data.lastName),
    suffix: cleanText(data.suffix),
    sex: cleanText(data.sex),
    birthdate: cleanText(data.birthdate),
    civilStatus: cleanText(data.civilStatus),
    purok: cleanText(data.purok),
    householdId: cleanText(data.householdId),
    isHead: false,
    address: cleanText(data.address),
    contactNumber: cleanText(data.contactNumber),
    occupation: cleanText(data.occupation),
    registeredVoter: false,
    pwd: false,
    fourPs: false,
    dateRegistered: cleanText(data.dateRegistered) || today,
  };

  for (const { field, label, required } of NAME_FIELDS) {
    const name = value[field];
    if (!name) {
      if (required) errors[field] = `${label} is required.`;
    } else if (name.length > 50) {
      errors[field] = `${label} must be 50 characters or fewer.`;
    } else if (!NAME_PATTERN.test(name)) {
      errors[field] = `${label} can only contain letters, spaces, periods, apostrophes and hyphens.`;
    }
  }

  if (value.suffix && !SUFFIXES.includes(value.suffix)) errors.suffix = 'Choose a suffix from the list.';
  if (!SEXES.includes(value.sex)) errors.sex = 'Select the resident’s sex.';
  if (!CIVIL_STATUSES.includes(value.civilStatus)) errors.civilStatus = 'Select a civil status.';
  if (!PUROKS.includes(value.purok)) errors.purok = 'Select a purok.';

  // ISO dates compare correctly as plain strings.
  if (!value.birthdate) {
    errors.birthdate = 'Birthdate is required.';
  } else if (!parseISODate(value.birthdate)) {
    errors.birthdate = 'Enter a valid date.';
  } else if (value.birthdate > today) {
    errors.birthdate = 'Birthdate cannot be in the future.';
  } else if (calculateAge(value.birthdate, today) > MAX_AGE) {
    errors.birthdate = `Birthdate cannot be more than ${MAX_AGE} years ago.`;
  }

  if (!parseISODate(value.dateRegistered)) {
    errors.dateRegistered = 'Enter a valid date.';
  } else if (value.dateRegistered > today) {
    errors.dateRegistered = 'Date registered cannot be in the future.';
  } else if (!errors.birthdate && value.dateRegistered < value.birthdate) {
    errors.dateRegistered = 'Date registered cannot be earlier than the birthdate.';
  }

  if (!value.householdId) {
    errors.householdId = 'Select a household.';
  } else if (value.householdId !== NEW_HOUSEHOLD && !householdIds.includes(value.householdId)) {
    errors.householdId = 'This household does not exist.';
  }

  if (!value.address) {
    errors.address = 'House no. and street are required.';
  } else if (value.address.length > 120) {
    errors.address = 'Address must be 120 characters or fewer.';
  }

  if (value.contactNumber) {
    const normalized = normalizeMobileNumber(value.contactNumber);
    if (normalized) value.contactNumber = normalized;
    else errors.contactNumber = 'Enter an 11-digit mobile number, e.g. 09XX-XXX-XXXX.';
  }

  if (value.occupation.length > 60) errors.occupation = 'Occupation must be 60 characters or fewer.';

  for (const field of BOOLEAN_FIELDS) {
    const raw = data[field];
    if (raw === undefined || typeof raw === 'boolean') value[field] = raw === true;
    else errors[field] = 'Must be true or false.';
  }
  // Whoever starts a new household is its head.
  if (value.householdId === NEW_HOUSEHOLD) value.isHead = true;

  return { valid: Object.keys(errors).length === 0, errors, value };
}

/** Validates a certificate request: { type, residentId, purpose }. */
export function validateCertificate(input, { residentIds = [] } = {}) {
  const data = asObject(input);
  const errors = {};
  const value = {
    type: cleanText(data.type),
    residentId: cleanText(data.residentId),
    purpose: cleanText(data.purpose),
  };

  if (!Object.hasOwn(CERTIFICATE_TYPES, value.type)) errors.type = 'Choose a certificate type.';

  if (!value.residentId) errors.residentId = 'Select a resident.';
  else if (!residentIds.includes(value.residentId)) errors.residentId = 'This resident does not exist.';

  if (!value.purpose) errors.purpose = 'State the purpose of the certificate.';
  else if (value.purpose.length < 3) errors.purpose = 'Purpose must be at least 3 characters.';
  else if (value.purpose.length > 120) errors.purpose = 'Purpose must be 120 characters or fewer.';

  return { valid: Object.keys(errors).length === 0, errors, value };
}
