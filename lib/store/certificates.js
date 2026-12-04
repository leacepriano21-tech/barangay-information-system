import { todayISO } from '../age.js';
import { CERTIFICATE_TYPES } from '../constants.js';
import { fullName } from '../format.js';
import { nextId } from '../ids.js';
import { validateCertificate } from '../validation.js';
import { readCollection, withWriteLock, writeCollections } from './db.js';

/** Issued certificates, newest first, optionally only one resident's and/or only the first `limit`. */
export async function listCertificates({ residentId, limit } = {}) {
  const certificates = await readCollection('certificates');
  const selected = residentId
    ? certificates.filter((certificate) => certificate.residentId === residentId)
    : certificates;
  selected.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  return limit ? selected.slice(0, limit) : selected;
}

export async function getCertificate(id) {
  const certificates = await readCollection('certificates');
  return certificates.find((certificate) => certificate.id === id) ?? null;
}

/** Certificates of residents who no longer exist keep their printed snapshot but lose the link. */
export function unlinkDeletedResidents(certificates, residents) {
  const residentIds = new Set(residents.map((resident) => resident.id));
  return certificates.map((certificate) =>
    certificate.residentId && !residentIds.has(certificate.residentId)
      ? { ...certificate, residentId: null }
      : certificate,
  );
}

/** Validates the request and logs a new certificate. Returns { certificate } or { errors }. */
export function issueCertificate(input, issuer) {
  return withWriteLock(async () => {
    const [certificates, residents, counters] = await Promise.all([
      readCollection('certificates'),
      readCollection('residents'),
      readCollection('counters'),
    ]);
    const { valid, errors, value } = validateCertificate(input, {
      residentIds: residents.map((resident) => resident.id),
    });
    if (!valid) return { errors };

    const resident = residents.find((candidate) => candidate.id === value.residentId);
    const issuedAt = new Date();
    const year = todayISO(issuedAt).slice(0, 4);
    const { prefix } = CERTIFICATE_TYPES[value.type];

    const id = nextId(certificates.map((existing) => existing.id), 'CERT-', 4, counters);
    // Control numbers run per type and year, e.g. BC-2026-0001.
    const controlNo = nextId(
      certificates.map((existing) => existing.controlNo),
      `${prefix}-${year}-`,
      4,
      id.counters,
    );

    const certificate = {
      id: id.id,
      controlNo: controlNo.id,
      type: value.type,
      purpose: value.purpose,
      residentId: resident.id,
      // Snapshot of the printed details, so a reprint always matches the original document.
      resident: {
        name: fullName(resident),
        sex: resident.sex,
        civilStatus: resident.civilStatus,
        birthdate: resident.birthdate,
        address: resident.address,
        purok: resident.purok,
        dateRegistered: resident.dateRegistered,
      },
      issuedAt: issuedAt.toISOString(),
      issuedBy: { username: issuer.username, name: issuer.name },
    };

    await writeCollections([
      ['counters', controlNo.counters],
      // Also finishes the unlinking if an earlier resident deletion stopped half-way.
      ['certificates', [...unlinkDeletedResidents(certificates, residents), certificate]],
    ]);
    return { certificate };
  });
}
