import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ageGroup, calculateAge, parseISODate, todayISO } from '../lib/age.js';

describe('parseISODate', () => {
  it('parses a real calendar date', () => {
    assert.deepEqual(parseISODate('2024-02-29'), { year: 2024, month: 2, day: 29 });
  });

  it('rejects impossible dates and other formats', () => {
    assert.equal(parseISODate('2023-02-29'), null);
    assert.equal(parseISODate('2026-13-01'), null);
    assert.equal(parseISODate('03/12/2026'), null);
    assert.equal(parseISODate(''), null);
    assert.equal(parseISODate(undefined), null);
  });
});

describe('todayISO', () => {
  it('uses Philippine time (UTC+8)', () => {
    // 4:30 PM UTC on Dec 2 is already 12:30 AM on Dec 3 in Manila.
    assert.equal(todayISO(new Date('2026-12-02T16:30:00Z')), '2026-12-03');
    assert.equal(todayISO(new Date('2026-12-02T15:59:00Z')), '2026-12-02');
  });
});

describe('calculateAge', () => {
  it('counts whole years', () => {
    assert.equal(calculateAge('1990-06-15', '2026-12-03'), 36);
  });

  it('does not count the year until the birthday is reached', () => {
    assert.equal(calculateAge('1990-12-04', '2026-12-03'), 35);
    assert.equal(calculateAge('1990-12-03', '2026-12-03'), 36);
  });

  it('handles leap-day birthdays in non-leap years', () => {
    assert.equal(calculateAge('2008-02-29', '2026-02-28'), 17);
    assert.equal(calculateAge('2008-02-29', '2026-03-01'), 18);
  });

  it('returns 0 for a baby born today', () => {
    assert.equal(calculateAge('2026-12-03', '2026-12-03'), 0);
  });

  it('returns null for invalid input or a future birthdate', () => {
    assert.equal(calculateAge('not-a-date', '2026-12-03'), null);
    assert.equal(calculateAge('2027-01-01', '2026-12-03'), null);
  });
});

describe('ageGroup', () => {
  it('maps ages to dashboard brackets', () => {
    assert.equal(ageGroup(0), '0–5');
    assert.equal(ageGroup(17), '13–17');
    assert.equal(ageGroup(18), '18–29');
    assert.equal(ageGroup(59), '45–59');
    assert.equal(ageGroup(60), '60+');
    assert.equal(ageGroup(104), '60+');
  });

  it('returns null for missing ages', () => {
    assert.equal(ageGroup(null), null);
    assert.equal(ageGroup(-1), null);
  });
});
