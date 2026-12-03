import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeDashboardStats } from '../lib/stats.js';

const TODAY = '2026-12-03';

function resident(overrides) {
  return {
    sex: 'Male',
    purok: 'Purok 1',
    birthdate: '1990-01-01',
    registeredVoter: false,
    pwd: false,
    fourPs: false,
    ...overrides,
  };
}

const residents = [
  resident({ sex: 'Female', birthdate: '1950-03-01', registeredVoter: true, pwd: true }), // 76
  resident({ birthdate: '1966-12-03', registeredVoter: true, purok: 'Purok 2' }), // 60 today
  resident({ sex: 'Female', birthdate: '2008-12-04', purok: 'Purok 2' }), // 17, turns 18 tomorrow
  resident({ birthdate: '2020-06-01', purok: 'Purok 3' }), // 6
  resident({ sex: 'Female', birthdate: '1995-08-20', registeredVoter: true }), // 31
];
const households = [{ id: 'HH-001' }, { id: 'HH-002' }];

describe('computeDashboardStats', () => {
  const stats = computeDashboardStats(residents, households, TODAY);

  it('computes the totals', () => {
    assert.deepEqual(stats.totals, {
      residents: 5,
      households: 2,
      voters: 3,
      seniors: 2,
      minors: 2,
      pwd: 1,
    });
  });

  it('lists every purok, including empty ones', () => {
    assert.equal(stats.byPurok.length, 6);
    assert.deepEqual(stats.byPurok.slice(0, 4), [
      { label: 'Purok 1', count: 2 },
      { label: 'Purok 2', count: 2 },
      { label: 'Purok 3', count: 1 },
      { label: 'Purok 4', count: 0 },
    ]);
  });

  it('splits by sex', () => {
    assert.deepEqual(stats.bySex, [
      { label: 'Male', count: 2 },
      { label: 'Female', count: 3 },
    ]);
  });

  it('groups by age bracket', () => {
    const counts = Object.fromEntries(stats.byAgeGroup.map(({ label, count }) => [label, count]));
    assert.deepEqual(counts, {
      '0–5': 0,
      '6–12': 1,
      '13–17': 1,
      '18–29': 0,
      '30–44': 1,
      '45–59': 0,
      '60+': 2,
    });
  });

  it('handles an empty barangay', () => {
    const empty = computeDashboardStats([], [], TODAY);
    assert.equal(empty.totals.residents, 0);
    assert.ok(empty.byPurok.every((row) => row.count === 0));
  });
});
