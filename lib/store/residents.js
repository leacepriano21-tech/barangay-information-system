import { todayISO } from '../age.js';
import {
  HOUSEHOLD_ID_PREFIX,
  assignHousehold,
  removeEmptyHouseholds,
  repairHouseholds,
} from '../households.js';
import { nextId, rememberIds } from '../ids.js';
import { validateResident } from '../validation.js';
import { unlinkDeletedResidents } from './certificates.js';
import { readCollection, withWriteLock, writeCollections } from './db.js';

const RESIDENT_ID_PREFIX = 'R-';

export function listResidents() {
  return readCollection('residents');
}

export async function getResident(id) {
  const residents = await listResidents();
  return residents.find((resident) => resident.id === id) ?? null;
}

function toRecord(id, value, householdId) {
  const record = { id, ...value, householdId };
  // Headship is stored once, on the household (headId), not on each resident.
  delete record.isHead;
  return record;
}

/**
 * Reads what a change to the residents needs. The counters first record every id in use now,
 * so ids freed by this change are never handed out again, and the household links are repaired
 * in case an earlier save stopped between two files.
 */
async function readForChange() {
  const [residents, households, counters] = await Promise.all([
    readCollection('residents'),
    readCollection('households'),
    readCollection('counters'),
  ]);
  const residentIds = residents.map((resident) => resident.id);
  const householdIds = households.map((household) => household.id);
  return {
    residents,
    households: repairHouseholds(households, residents),
    counters: rememberIds(
      rememberIds(counters, RESIDENT_ID_PREFIX, residentIds),
      HOUSEHOLD_ID_PREFIX,
      householdIds,
    ),
  };
}

// Write order for a new or edited resident: counters first (a skipped number is harmless, a reused
// one is not), then households, then residents. If the last rename fails, the households point at
// a resident who was not saved, which repairHouseholds clears on the next change.

/** Validates and saves a new resident. Returns { resident } or { errors }. */
export function createResident(input) {
  return withWriteLock(async () => {
    const { residents, households, counters } = await readForChange();
    const { valid, errors, value } = validateResident(input, {
      householdIds: households.map((household) => household.id),
    });
    if (!valid) return { errors };

    const { id, counters: withResident } = nextId(
      residents.map((resident) => resident.id),
      RESIDENT_ID_PREFIX,
      4,
      counters,
    );
    const placement = assignHousehold(households, id, value, todayISO(), withResident);
    const resident = toRecord(id, value, placement.householdId);

    await writeCollections([
      ['counters', placement.counters],
      ['households', placement.households],
      ['residents', [...residents, resident]],
    ]);
    return { resident };
  });
}

/** Validates and replaces a resident's details. Returns { resident }, { errors } or { notFound: true }. */
export function updateResident(id, input) {
  return withWriteLock(async () => {
    const { residents, households, counters } = await readForChange();
    if (!residents.some((resident) => resident.id === id)) return { notFound: true };

    const { valid, errors, value } = validateResident(input, {
      householdIds: households.map((household) => household.id),
    });
    if (!valid) return { errors };

    const placement = assignHousehold(households, id, value, todayISO(), counters);
    const resident = toRecord(id, value, placement.householdId);
    const nextResidents = residents.map((existing) => (existing.id === id ? resident : existing));

    await writeCollections([
      ['counters', placement.counters],
      ['households', removeEmptyHouseholds(placement.households, nextResidents)],
      ['residents', nextResidents],
    ]);
    return { resident };
  });
}

/**
 * Deletes a resident. Their households lose them as head (and disappear if now empty);
 * issued certificates stay in the log with their stored snapshot but are unlinked.
 * Returns false when the resident does not exist.
 */
export function deleteResident(id) {
  return withWriteLock(async () => {
    const [{ residents, households, counters }, certificates] = await Promise.all([
      readForChange(),
      readCollection('certificates'),
    ]);
    if (!residents.some((resident) => resident.id === id)) return false;

    const nextResidents = residents.filter((resident) => resident.id !== id);

    // The resident goes first: if a later rename fails, all that is left are links to a resident
    // who no longer exists, which the next change clears.
    await writeCollections([
      ['counters', counters],
      ['residents', nextResidents],
      ['households', repairHouseholds(households, nextResidents)],
      ['certificates', unlinkDeletedResidents(certificates, nextResidents)],
    ]);
    return true;
  });
}
