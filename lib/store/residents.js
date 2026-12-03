import { todayISO } from '../age.js';
import { assignHousehold, removeEmptyHouseholds } from '../households.js';
import { nextId } from '../ids.js';
import { validateResident } from '../validation.js';
import { readCollection, withWriteLock, writeCollection } from './db.js';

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

/** Validates and saves a new resident. Returns { resident } or { errors }. */
export function createResident(input) {
  return withWriteLock(async () => {
    const [residents, households] = await Promise.all([
      readCollection('residents'),
      readCollection('households'),
    ]);
    const { valid, errors, value } = validateResident(input, {
      householdIds: households.map((household) => household.id),
    });
    if (!valid) return { errors };

    const id = nextId(residents.map((resident) => resident.id), 'R-', 4);
    const placement = assignHousehold(households, id, value, todayISO());
    const resident = toRecord(id, value, placement.householdId);

    await writeCollection('households', placement.households);
    await writeCollection('residents', [...residents, resident]);
    return { resident };
  });
}

/** Validates and replaces a resident's details. Returns { resident }, { errors } or { notFound: true }. */
export function updateResident(id, input) {
  return withWriteLock(async () => {
    const [residents, households] = await Promise.all([
      readCollection('residents'),
      readCollection('households'),
    ]);
    if (!residents.some((resident) => resident.id === id)) return { notFound: true };

    const { valid, errors, value } = validateResident(input, {
      householdIds: households.map((household) => household.id),
    });
    if (!valid) return { errors };

    const placement = assignHousehold(households, id, value, todayISO());
    const resident = toRecord(id, value, placement.householdId);
    const nextResidents = residents.map((existing) => (existing.id === id ? resident : existing));

    await writeCollection('households', removeEmptyHouseholds(placement.households, nextResidents));
    await writeCollection('residents', nextResidents);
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
    const [residents, households, certificates] = await Promise.all([
      readCollection('residents'),
      readCollection('households'),
      readCollection('certificates'),
    ]);
    if (!residents.some((resident) => resident.id === id)) return false;

    const nextResidents = residents.filter((resident) => resident.id !== id);
    const nextHouseholds = removeEmptyHouseholds(
      households.map((household) => (household.headId === id ? { ...household, headId: null } : household)),
      nextResidents,
    );
    const nextCertificates = certificates.map((certificate) =>
      certificate.residentId === id ? { ...certificate, residentId: null } : certificate,
    );

    await writeCollection('certificates', nextCertificates);
    await writeCollection('households', nextHouseholds);
    await writeCollection('residents', nextResidents);
    return true;
  });
}
