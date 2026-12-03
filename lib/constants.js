export const PUROKS = ['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4', 'Purok 5', 'Purok 6'];

export const SEXES = ['Male', 'Female'];

export const CIVIL_STATUSES = ['Single', 'Married', 'Widowed', 'Separated', 'Annulled'];

export const SUFFIXES = ['Jr.', 'Sr.', 'II', 'III', 'IV', 'V'];

export const ROLES = { ADMIN: 'admin', STAFF: 'staff' };

export const ADULT_AGE = 18;
export const SENIOR_AGE = 60;

export const AGE_GROUPS = [
  { label: '0–5', min: 0, max: 5 },
  { label: '6–12', min: 6, max: 12 },
  { label: '13–17', min: 13, max: 17 },
  { label: '18–29', min: 18, max: 29 },
  { label: '30–44', min: 30, max: 44 },
  { label: '45–59', min: 45, max: 59 },
  { label: '60+', min: 60, max: Infinity },
];

export const CERTIFICATE_TYPES = {
  clearance: { label: 'Barangay Clearance', prefix: 'BC' },
  residency: { label: 'Certificate of Residency', prefix: 'CR' },
};

// Value of the household field when a resident starts a new household.
export const NEW_HOUSEHOLD = 'new';

export const PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

// All "today" calculations and displayed times use Philippine time, whatever the server's time zone.
export const TIME_ZONE = 'Asia/Manila';

// Placeholder letterhead details. Replace them with the real barangay's information before use.
export const BARANGAY = {
  name: 'Barangay Sample',
  city: 'Butuan City',
  cityFormal: 'City of Butuan',
  punongBarangay: 'Hon. Juan A. Dela Cruz',
};
