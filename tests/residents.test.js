import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assignHousehold, removeEmptyHouseholds } from '../lib/households.js';
import { nextId } from '../lib/ids.js';
import { parseResidentFilters, queryResidents } from '../lib/residents.js';

const residents = [
  { id: 'R-1', firstName: 'Christian', middleName: 'Dela Peña', lastName: 'Bacarro', suffix: '', sex: 'Male', purok: 'Purok 6', civilStatus: 'Married', registeredVoter: true, householdId: 'HH-1' },
  { id: 'R-2', firstName: 'Ana', middleName: '', lastName: 'Abella', suffix: '', sex: 'Female', purok: 'Purok 2', civilStatus: 'Single', registeredVoter: false, householdId: 'HH-2' },
  { id: 'R-3', firstName: 'Ramil', middleName: 'Cruz', lastName: 'Abella', suffix: 'Jr.', sex: 'Male', purok: 'Purok 2', civilStatus: 'Married', registeredVoter: true, householdId: 'HH-2' },
];

describe('parseResidentFilters', () => {
  it('keeps valid values and drops invalid ones', () => {
    const filters = parseResidentFilters({
      q: '  abella ',
      purok: 'Purok 2',
      sex: 'Unknown',
      voter: 'yes',
      page: '-3',
      pageSize: '500',
    });
    assert.deepEqual(filters, {
      q: 'abella',
      purok: 'Purok 2',
      sex: '',
      civilStatus: '',
      voter: 'yes',
      page: 1,
      pageSize: 100,
    });
  });
});

describe('queryResidents', () => {
  it('sorts by last name, then first name', () => {
    const { items } = queryResidents(residents);
    assert.deepEqual(items.map((r) => r.id), ['R-2', 'R-3', 'R-1']);
  });

  it('searches names without caring about case or accents', () => {
    assert.deepEqual(queryResidents(residents, { q: 'PENA' }).items.map((r) => r.id), ['R-1']);
    assert.deepEqual(queryResidents(residents, { q: 'ramil abella' }).items.map((r) => r.id), ['R-3']);
  });

  it('combines filters', () => {
    const result = queryResidents(residents, { purok: 'Purok 2', voter: 'yes' });
    assert.deepEqual(result.items.map((r) => r.id), ['R-3']);
    assert.equal(result.total, 1);
  });

  it('pages results and clamps out-of-range pages', () => {
    const result = queryResidents(residents, { page: 9, pageSize: 2 });
    assert.equal(result.totalPages, 2);
    assert.equal(result.page, 2);
    assert.deepEqual(result.items.map((r) => r.id), ['R-1']);
  });
});

describe('household rules', () => {
  const households = [
    { id: 'HH-001', headId: 'R-1' },
    { id: 'HH-002', headId: 'R-2' },
  ];

  it('creates a new household with the resident as head', () => {
    const result = assignHousehold(households, 'R-9', { householdId: 'new', isHead: true }, '2026-12-03');
    assert.equal(result.householdId, 'HH-003');
    assert.deepEqual(result.households.at(-1), {
      id: 'HH-003',
      headId: 'R-9',
      dateRegistered: '2026-12-03',
    });
  });

  it('replaces the head of an existing household', () => {
    const result = assignHousehold(households, 'R-3', { householdId: 'HH-002', isHead: true });
    assert.equal(result.households[1].headId, 'R-3');
  });

  it('clears the head role when the head moves to another household', () => {
    const result = assignHousehold(households, 'R-1', { householdId: 'HH-002', isHead: false });
    assert.equal(result.households[0].headId, null);
    assert.equal(result.households[1].headId, 'R-2');
  });

  it('removes households that have no members left', () => {
    const remaining = removeEmptyHouseholds(households, [{ id: 'R-2', householdId: 'HH-002' }]);
    assert.deepEqual(remaining.map((h) => h.id), ['HH-002']);
  });
});

describe('nextId', () => {
  it('continues after the highest existing number', () => {
    assert.equal(nextId(['R-0001', 'R-0010', 'R-0002'], 'R-', 4), 'R-0011');
    assert.equal(nextId([], 'HH-', 3), 'HH-001');
    assert.equal(nextId(['BC-2025-0007', 'BC-2026-0002'], 'BC-2026-', 4), 'BC-2026-0003');
  });
});
