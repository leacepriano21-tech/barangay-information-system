// Data access layer for pages. Every read checks the session first, so a page never renders
// records for a visitor who is not signed in: not if proxy.js or its matcher changes, and not on
// client-side navigation, where the (app) layout is not rendered again and its check does not run.
// Route handlers use authorize() from auth.js instead, which answers with a JSON 401 or 403.
import { requireUser } from './auth.js';
import * as certificates from './store/certificates.js';
import * as households from './store/households.js';
import * as residents from './store/residents.js';

function signedInOnly(read) {
  return async (...args) => {
    await requireUser();
    return read(...args);
  };
}

export const listResidents = signedInOnly(residents.listResidents);
export const getResident = signedInOnly(residents.getResident);
export const listHouseholds = signedInOnly(households.listHouseholds);
export const listHouseholdSummaries = signedInOnly(households.listHouseholdSummaries);
export const getHouseholdSummary = signedInOnly(households.getHouseholdSummary);
export const listCertificates = signedInOnly(certificates.listCertificates);
export const getCertificate = signedInOnly(certificates.getCertificate);
