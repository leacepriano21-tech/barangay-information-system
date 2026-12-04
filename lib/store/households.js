import { repairHouseholds, summarizeHouseholds } from '../households.js';
import { readCollection } from './db.js';

export function listHouseholds() {
  return readCollection('households');
}

/** Every household with its head and members, ordered by household id. */
export async function listHouseholdSummaries() {
  const [households, residents] = await Promise.all([
    readCollection('households'),
    readCollection('residents'),
  ]);
  // Repairing here as well shows consistent links even before the next change saves the repair.
  return summarizeHouseholds(repairHouseholds(households, residents), residents).sort((a, b) =>
    a.id.localeCompare(b.id),
  );
}

export async function getHouseholdSummary(id) {
  const summaries = await listHouseholdSummaries();
  return summaries.find((household) => household.id === id) ?? null;
}
