import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeMobileNumber, validateCertificate, validateResident } from '../lib/validation.js';

const TODAY = '2026-12-03';
const HOUSEHOLD_IDS = ['HH-001', 'HH-002'];

function validResident(overrides = {}) {
  return {
    firstName: 'Maria',
    middleName: 'Reyes',
    lastName: 'Dela Cruz',
    suffix: '',
    sex: 'Female',
    birthdate: '1990-05-10',
    civilStatus: 'Married',
    purok: 'Purok 2',
    householdId: 'HH-001',
    isHead: false,
    address: '8 Mabini St.',
    contactNumber: '09170000099',
    occupation: 'Teacher',
    registeredVoter: true,
    pwd: false,
    fourPs: false,
    dateRegistered: '2020-01-15',
    ...overrides,
  };
}

function check(input) {
  return validateResident(input, { householdIds: HOUSEHOLD_IDS, today: TODAY });
}

describe('validateResident', () => {
  it('accepts a complete resident and normalises the values', () => {
    const result = check(validResident({ firstName: '  Maria  Luz ', contactNumber: '+63 917 000 0099' }));
    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, {});
    assert.equal(result.value.firstName, 'Maria Luz');
    assert.equal(result.value.contactNumber, '0917-000-0099');
  });

  it('reports every missing required field', () => {
    const result = check({});
    assert.equal(result.valid, false);
    for (const field of ['firstName', 'lastName', 'sex', 'birthdate', 'civilStatus', 'purok', 'householdId', 'address']) {
      assert.ok(result.errors[field], `expected an error for ${field}`);
    }
    assert.equal(result.errors.middleName, undefined);
    assert.equal(result.errors.contactNumber, undefined);
  });

  it('rejects impossible and future birthdates', () => {
    assert.match(check(validResident({ birthdate: '2023-02-30' })).errors.birthdate, /valid date/);
    assert.match(check(validResident({ birthdate: '2027-01-01' })).errors.birthdate, /future/);
    assert.match(check(validResident({ birthdate: '1850-01-01' })).errors.birthdate, /130 years/);
  });

  it('rejects a registration date before the birthdate or in the future', () => {
    assert.match(check(validResident({ dateRegistered: '1989-01-01' })).errors.dateRegistered, /earlier/);
    assert.match(check(validResident({ dateRegistered: '2026-12-04' })).errors.dateRegistered, /future/);
  });

  it('defaults the registration date to today', () => {
    assert.equal(check(validResident({ dateRegistered: '' })).value.dateRegistered, TODAY);
  });

  it('only allows known values for sex, civil status, purok and suffix', () => {
    const result = check(
      validResident({ sex: 'Other', civilStatus: 'Complicated', purok: 'Purok 99', suffix: 'Esq.' }),
    );
    assert.deepEqual(Object.keys(result.errors).sort(), ['civilStatus', 'purok', 'sex', 'suffix']);
  });

  it('rejects names with digits or symbols but allows ñ, spaces and hyphens', () => {
    assert.ok(check(validResident({ lastName: 'R0bot' })).errors.lastName);
    assert.ok(check(validResident({ firstName: '<script>' })).errors.firstName);
    assert.equal(check(validResident({ lastName: 'Peña-Santos' })).valid, true);
  });

  it('accepts straight and typographic apostrophes in names', () => {
    assert.equal(check(validResident({ lastName: "D'Souza" })).valid, true);
    const curly = check(validResident({ lastName: 'D’Souza', firstName: 'Ma’ayan' }));
    assert.equal(curly.valid, true);
    assert.equal(curly.value.lastName, 'D’Souza');
    assert.ok(check(validResident({ lastName: '’Souza' })).errors.lastName, 'must start with a letter');
  });

  it('requires an existing household, or "new"', () => {
    assert.match(check(validResident({ householdId: 'HH-999' })).errors.householdId, /does not exist/);
    const result = check(validResident({ householdId: 'new', isHead: false }));
    assert.equal(result.valid, true);
    assert.equal(result.value.isHead, true, 'whoever starts a household is its head');
  });

  it('rejects non-boolean flags instead of guessing', () => {
    assert.ok(check(validResident({ registeredVoter: 'yes' })).errors.registeredVoter);
  });

  it('treats a non-object body as empty', () => {
    assert.equal(validateResident(null).valid, false);
    assert.equal(validateResident(['Maria']).valid, false);
  });
});

describe('normalizeMobileNumber', () => {
  it('formats valid Philippine mobile numbers', () => {
    assert.equal(normalizeMobileNumber('09170000001'), '0917-000-0001');
    assert.equal(normalizeMobileNumber('0917-000-0001'), '0917-000-0001');
    assert.equal(normalizeMobileNumber('+639170000001'), '0917-000-0001');
  });

  it('rejects anything else', () => {
    assert.equal(normalizeMobileNumber('12345'), null);
    assert.equal(normalizeMobileNumber('0817-000-0001'), null);
    assert.equal(normalizeMobileNumber('0917-000-00011'), null);
  });
});

describe('validateCertificate', () => {
  const options = { residentIds: ['R-0001'] };

  it('accepts a valid request', () => {
    const result = validateCertificate(
      { type: 'clearance', residentId: 'R-0001', purpose: ' Employment ' },
      options,
    );
    assert.equal(result.valid, true);
    assert.equal(result.value.purpose, 'Employment');
  });

  it('rejects unknown types, residents and empty purposes', () => {
    const result = validateCertificate({ type: 'passport', residentId: 'R-9999', purpose: '' }, options);
    assert.deepEqual(Object.keys(result.errors).sort(), ['purpose', 'residentId', 'type']);
  });
});
