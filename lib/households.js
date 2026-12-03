// Household membership rules. Pure functions: they take arrays and return new arrays.
import { NEW_HOUSEHOLD } from './constants.js';
import { fullName } from './format.js';
import { nextId } from './ids.js';

/**
 * Places a resident in a household and keeps the "head of household" links consistent:
 * - "new" creates a household with the resident as head;
 * - `isHead` makes the resident head of the chosen household (replacing the previous head);
 * - a resident who leaves a household, or stops being head, is removed as its head.
 * Returns { households, householdId } where householdId is the resident's final household.
 */
export function assignHousehold(households, residentId, { householdId, isHead }, today) {
  const isNew = householdId === NEW_HOUSEHOLD;
  const existingIds = households.map((household) => household.id);
  const targetId = isNew ? nextId(existingIds, 'HH-', 3) : householdId;

  const updated = households.map((household) => {
    if (household.id === targetId && isHead) return { ...household, headId: residentId };
    if (household.headId === residentId) return { ...household, headId: null };
    return household;
  });

  if (isNew) updated.push({ id: targetId, headId: residentId, dateRegistered: today });

  return { households: updated, householdId: targetId };
}

/** Drops households that no longer have any members. */
export function removeEmptyHouseholds(households, residents) {
  const occupied = new Set(residents.map((resident) => resident.householdId));
  return households.filter((household) => occupied.has(household.id));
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
