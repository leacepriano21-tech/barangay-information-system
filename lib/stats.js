import { ageGroup, calculateAge, todayISO } from './age.js';
import { ADULT_AGE, AGE_GROUPS, PUROKS, SENIOR_AGE, SEXES } from './constants.js';

function countBy(labels, items, getLabel) {
  const counts = new Map(labels.map((label) => [label, 0]));
  for (const item of items) {
    const label = getLabel(item);
    if (counts.has(label)) counts.set(label, counts.get(label) + 1);
  }
  return labels.map((label) => ({ label, count: counts.get(label) }));
}

/** Totals and breakdowns shown on the dashboard. */
export function computeDashboardStats(residents, households, today = todayISO()) {
  const withAge = residents.map((resident) => ({
    ...resident,
    age: calculateAge(resident.birthdate, today),
  }));

  return {
    totals: {
      residents: residents.length,
      households: households.length,
      voters: residents.filter((resident) => resident.registeredVoter).length,
      seniors: withAge.filter((resident) => resident.age >= SENIOR_AGE).length,
      minors: withAge.filter((resident) => resident.age !== null && resident.age < ADULT_AGE).length,
      pwd: residents.filter((resident) => resident.pwd).length,
    },
    byPurok: countBy(PUROKS, residents, (resident) => resident.purok),
    bySex: countBy(SEXES, residents, (resident) => resident.sex),
    byAgeGroup: countBy(
      AGE_GROUPS.map((group) => group.label),
      withAge,
      (resident) => ageGroup(resident.age),
    ),
  };
}
