import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assignHousehold, removeEmptyHouseholds, repairHouseholds } from '../lib/households.js';
import { nextId, rememberIds } from '../lib/ids.js';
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

  it('matches straight and typographic apostrophes alike', () => {
    const withApostrophe = [...residents, { ...residents[1], id: 'R-4', lastName: 'D’Souza' }];
    assert.deepEqual(queryResidents(withApostrophe, { q: "d'souza" }).items.map((r) => r.id), ['R-4']);
    assert.deepEqual(queryResidents(withApostrophe, { q: 'D’SOUZA' }).items.map((r) => r.id), ['R-4']);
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
    assert.deepEqual(result.counters, { 'HH-': 3 });
  });

  it('does not reuse the id of a household that was removed', () => {
    const counters = { 'HH-': 5 }; // HH-003 to HH-005 existed once
    const result = assignHousehold(households, 'R-9', { householdId: 'new', isHead: true }, '2026-12-03', counters);
    assert.equal(result.householdId, 'HH-006');
    assert.deepEqual(result.counters, { 'HH-': 6 });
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

describe('repairHouseholds', () => {
  it('leaves consistent data alone', () => {
    const households = [{ id: 'HH-001', headId: 'R-1', dateRegistered: '2020-01-01' }];
    const members = [
      { id: 'R-1', householdId: 'HH-001' },
      { id: 'R-2', householdId: 'HH-001' },
    ];
    assert.deepEqual(repairHouseholds(households, members), households);
  });

  it('undoes a new household whose resident was never saved', () => {
    // A create stopped after households.json was saved but before residents.json was.
    const households = [
      { id: 'HH-001', headId: 'R-1', dateRegistered: '2020-01-01' },
      { id: 'HH-002', headId: 'R-9', dateRegistered: '2026-12-03' },
    ];
    const repaired = repairHouseholds(households, [{ id: 'R-1', householdId: 'HH-001' }]);
    assert.deepEqual(repaired.map((h) => h.id), ['HH-001']);
  });

  it('clears a head who is missing or lives in another household', () => {
    const households = [
      { id: 'HH-001', headId: 'R-9', dateRegistered: '2020-01-01' },
      { id: 'HH-002', headId: 'R-1', dateRegistered: '2020-01-01' },
    ];
    const members = [
      { id: 'R-1', householdId: 'HH-001' },
      { id: 'R-2', householdId: 'HH-002' },
    ];
    assert.deepEqual(
      repairHouseholds(households, members).map((h) => [h.id, h.headId]),
      [
        ['HH-001', null],
        ['HH-002', null],
      ],
    );
  });

  it('gives back a household that residents still point to', () => {
    const members = [{ id: 'R-1', householdId: 'HH-004', dateRegistered: '2021-05-01' }];
    assert.deepEqual(repairHouseholds([], members), [
      { id: 'HH-004', headId: null, dateRegistered: '2021-05-01' },
    ]);
  });
});

describe('nextId', () => {
  it('continues after the highest existing number', () => {
    assert.equal(nextId(['R-0001', 'R-0010', 'R-0002'], 'R-', 4).id, 'R-0011');
    assert.equal(nextId([], 'HH-', 3).id, 'HH-001');
    assert.equal(nextId(['BC-2025-0007', 'BC-2026-0002'], 'BC-2026-', 4).id, 'BC-2026-0003');
  });

  it('never hands out a number the counters have already used', () => {
    // R-0011 and R-0012 were created and later deleted: the counter still remembers 12.
    const result = nextId(['R-0001', 'R-0010'], 'R-', 4, { 'R-': 12, 'HH-': 4 });
    assert.equal(result.id, 'R-0013');
    assert.deepEqual(result.counters, { 'R-': 13, 'HH-': 4 });
  });

  it('trusts existing ids over a counter that is behind (data from before the counters)', () => {
    assert.equal(nextId(['R-0020'], 'R-', 4, { 'R-': 3 }).id, 'R-0021');
  });
});

describe('rememberIds', () => {
  it('raises the counter to the highest id in use and never lowers it', () => {
    assert.deepEqual(rememberIds({}, 'R-', ['R-0003', 'R-0009']), { 'R-': 9 });
    assert.deepEqual(rememberIds({ 'R-': 15 }, 'R-', ['R-0009']), { 'R-': 15 });
    assert.deepEqual(rememberIds({}, 'HH-', []), {});
  });
});
