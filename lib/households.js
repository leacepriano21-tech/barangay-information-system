// Household membership rules. Pure functions: they take arrays and return new arrays.
import { NEW_HOUSEHOLD } from './constants.js';
import { fullName } from './format.js';
import { nextId } from './ids.js';

export const HOUSEHOLD_ID_PREFIX = 'HH-';

/**
 * Places a resident in a household and keeps the "head of household" links consistent:
 * - "new" creates a household with the resident as head;
 * - `isHead` makes the resident head of the chosen household (replacing the previous head);
 * - a resident who leaves a household, or stops being head, is removed as its head.
 * `counters` are the stored id counters (see lib/ids.js).
 * Returns { households, householdId, counters } where householdId is the resident's final household.
 */
export function assignHousehold(households, residentId, { householdId, isHead }, today, counters = {}) {
  const isNew = householdId === NEW_HOUSEHOLD;
  let targetId = householdId;
  let nextCounters = counters;
  if (isNew) {
    const existingIds = households.map((household) => household.id);
    const created = nextId(existingIds, HOUSEHOLD_ID_PREFIX, 3, counters);
    targetId = created.id;
    nextCounters = created.counters;
  }

  const updated = households.map((household) => {
    if (household.id === targetId && isHead) return { ...household, headId: residentId };
    if (household.headId === residentId) return { ...household, headId: null };
    return household;
  });

  if (isNew) updated.push({ id: targetId, headId: residentId, dateRegistered: today });

  return { households: updated, householdId: targetId, counters: nextCounters };
}

/** Drops households that no longer have any members. */
export function removeEmptyHouseholds(households, residents) {
  const occupied = new Set(residents.map((resident) => resident.householdId));
  return households.filter((household) => occupied.has(household.id));
}

/**
 * Brings the households back in line with the residents: a household without members is dropped,
 * a head who is not a member is cleared, and a resident whose household is missing gets it back
 * (without a head). A change is saved to two or three files one after another, and this repairs
 * whatever links a save that stopped half-way can leave behind.
 */
export function repairHouseholds(households, residents) {
  const membersByHousehold = Map.groupBy(residents, (resident) => resident.householdId);

  const repaired = removeEmptyHouseholds(households, residents).map((household) => {
    const headIsMember = membersByHousehold.get(household.id).some((member) => member.id === household.headId);
    return household.headId == null || headIsMember ? household : { ...household, headId: null };
  });

  const known = new Set(repaired.map((household) => household.id));
  for (const [householdId, members] of membersByHousehold) {
    if (householdId && !known.has(householdId)) {
      repaired.push({ id: householdId, headId: null, dateRegistered: members[0].dateRegistered });
    }
  }
  return repaired;
}

/**
 * Joins each household with its members. Purok and address come from the head
 * (or the first member when the household has no head).
 */
export function summarizeHouseholds(households, residents) {
  return households.map((household) => {
    const members = residents
      .filter((resident) => resident.householdId === household.id)
      .sort((a, b) => {
        if (a.id === household.headId) return -1;
        if (b.id === household.headId) return 1;
        return a.birthdate.localeCompare(b.birthdate);
      });
    const head = members.find((member) => member.id === household.headId) ?? null;
    const reference = head ?? members[0];

    return {
      ...household,
      head,
      members,
      purok: reference?.purok ?? '',
      address: reference?.address ?? '',
    };
  });
}

/** The small subset of household data the resident form needs for its household picker. */
export function toHouseholdOptions(summaries) {
  return summaries.map((household) => ({
    id: household.id,
    headId: household.headId,
    headName: household.head ? fullName(household.head) : null,
    purok: household.purok,
    address: household.address,
  }));
}
