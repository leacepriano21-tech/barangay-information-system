import assert from 'node:assert/strict';
import { access, copyFile, cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, beforeEach, describe, it } from 'node:test';
import { todayISO } from '../lib/age.js';

// The store keeps its files in <current directory>/data, so these tests run in a scratch directory
// that holds only a copy of data/seed/. Each test file runs in its own process, so chdir is safe.
const startDir = process.cwd();
const workDir = await mkdtemp(path.join(os.tmpdir(), 'bis-store-'));
const dataDir = path.join(workDir, 'data');
const seedDir = path.join(dataDir, 'seed');
await cp(path.join(import.meta.dirname, '..', 'data', 'seed'), seedDir, { recursive: true });
process.chdir(workDir);

const { readCollection, withWriteLock, writeCollections } = await import('../lib/store/db.js');
const { createResident, deleteResident, updateResident } = await import('../lib/store/residents.js');
const { issueCertificate } = await import('../lib/store/certificates.js');
const { listHouseholdSummaries } = await import('../lib/store/households.js');

after(async () => {
  process.chdir(startDir);
  await rm(workDir, { recursive: true, force: true });
});

const ISSUER = { username: 'staff', name: 'Demo Staff' };

async function readJson(name) {
  return JSON.parse(await readFile(path.join(dataDir, `${name}.json`), 'utf8'));
}

async function exists(file) {
  return access(file).then(
    () => true,
    () => false,
  );
}

/** What `npm run seed` does: demo data back in place, id counters cleared. */
async function resetData() {
  for (const file of await readdir(seedDir)) await copyFile(path.join(seedDir, file), path.join(dataDir, file));
  await rm(path.join(dataDir, 'counters.json'), { force: true });
}

function resident(overrides = {}) {
  return {
    firstName: 'Liza',
    lastName: 'Testing',
    sex: 'Female',
    birthdate: '1990-01-01',
    civilStatus: 'Single',
    purok: 'Purok 1',
    householdId: 'HH-001',
    address: '1 Test St.',
    ...overrides,
  };
}

/** Next control number for a prefix such as "BC-2026-", given the certificates in data/seed/. */
async function expectedControlNo(prefix, offset = 1) {
  const seeded = (await readJson('seed/certificates')).map((certificate) => certificate.controlNo);
  const used = seeded.filter((number) => number.startsWith(prefix)).length;
  return `${prefix}${String(used + offset).padStart(4, '0')}`;
}

describe('first run', () => {
  it('creates the working data files from data/seed/', async () => {
    assert.equal(await exists(path.join(dataDir, 'residents.json')), false);

    const residents = await readCollection('residents');
    assert.equal(residents.length, (await readJson('seed/residents')).length);
    for (const name of ['residents', 'households', 'certificates', 'users']) {
      assert.deepEqual(await readJson(name), await readJson(`seed/${name}`), name);
    }
    assert.deepEqual(await readCollection('counters'), {}, 'counters start empty');
  });
});

describe('store changes', () => {
  beforeEach(resetData);

  it('saves concurrent creates one after another, with distinct ids (write lock)', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) => createResident(resident({ firstName: `Person ${'ABCDE'[i]}` }))),
    );
    const ids = results.map((result) => result.resident.id);
    assert.deepEqual(ids, ['R-0027', 'R-0028', 'R-0029', 'R-0030', 'R-0031']);
    const saved = await readJson('residents');
    assert.equal(saved.length, 31);
    assert.deepEqual(saved.slice(-5).map((r) => r.firstName), ['Person A', 'Person B', 'Person C', 'Person D', 'Person E']);
  });

  it('keeps the queue going after a failed change', async () => {
    await assert.rejects(
      withWriteLock(async () => {
        throw new Error('boom');
      }),
      /boom/,
    );
    const { resident: created } = await createResident(resident());
    assert.equal(created.id, 'R-0027');
  });

  it('changes nothing when the input is invalid', async () => {
    const before = await readJson('residents');
    const result = await createResident(resident({ firstName: '' }));
    assert.ok(result.errors.firstName);
    assert.deepEqual(await readJson('residents'), before);
    assert.equal(await exists(path.join(dataDir, 'counters.json')), false);
  });

  it('never reuses the id of a deleted resident or household', async () => {
    const first = await createResident(resident({ householdId: 'new' }));
    assert.equal(first.resident.id, 'R-0027');
    assert.equal(first.resident.householdId, 'HH-011');

    assert.equal(await deleteResident('R-0027'), true);
    assert.ok(!(await readJson('households')).some((household) => household.id === 'HH-011'));

    const second = await createResident(resident({ householdId: 'new' }));
    assert.equal(second.resident.id, 'R-0028');
    assert.equal(second.resident.householdId, 'HH-012');
    assert.deepEqual(await readJson('counters'), { 'R-': 28, 'HH-': 12 });
  });

  it('migrates data saved without counters: the first delete already records the highest id', async () => {
    assert.equal(await exists(path.join(dataDir, 'counters.json')), false);
    await deleteResident('R-0026');
    const { resident: created } = await createResident(resident());
    assert.equal(created.id, 'R-0027');
  });

  it('frees a household id when its last member moves out, and does not hand it out again', async () => {
    const { resident: mover } = await createResident(resident({ householdId: 'new' }));
    assert.equal(mover.householdId, 'HH-011');
    const moved = await updateResident(mover.id, resident({ householdId: 'HH-002' }));
    assert.equal(moved.resident.householdId, 'HH-002');
    assert.ok(!(await readJson('households')).some((household) => household.id === 'HH-011'));

    const { resident: next } = await createResident(resident({ householdId: 'new' }));
    assert.equal(next.householdId, 'HH-012');
  });

  it('deleting a resident cascades to households and certificates', async () => {
    const { resident: head } = await createResident(resident({ householdId: 'new', firstName: 'Head' }));
    const { resident: member } = await createResident(resident({ householdId: head.householdId, firstName: 'Member' }));
    const { certificate } = await issueCertificate(
      { type: 'clearance', residentId: head.id, purpose: 'Employment requirement' },
      ISSUER,
    );

    await deleteResident(head.id);
    let household = (await readJson('households')).find((candidate) => candidate.id === head.householdId);
    assert.equal(household.headId, null, 'the household loses its head but keeps its member');
    const kept = (await readJson('certificates')).find((candidate) => candidate.id === certificate.id);
    assert.equal(kept.residentId, null, 'the certificate is unlinked');
    assert.equal(kept.resident.name, 'Head Testing', 'but keeps its printed snapshot');

    await deleteResident(member.id);
    household = (await readJson('households')).find((candidate) => candidate.id === head.householdId);
    assert.equal(household, undefined, 'an empty household is removed');
    assert.equal(await deleteResident(member.id), false, 'deleting twice reports not found');
  });

  it('numbers certificates per type and year, after the existing ones', async () => {
    const year = todayISO().slice(0, 4);
    const issue = (type) => issueCertificate({ type, residentId: 'R-0001', purpose: 'Testing' }, ISSUER);

    const clearance = (await issue('clearance')).certificate;
    const residency = (await issue('residency')).certificate;
    const clearance2 = (await issue('clearance')).certificate;

    assert.deepEqual(
      [clearance.id, residency.id, clearance2.id],
      ['CERT-0004', 'CERT-0005', 'CERT-0006'],
    );
    assert.equal(clearance.controlNo, await expectedControlNo(`BC-${year}-`));
    assert.equal(residency.controlNo, await expectedControlNo(`CR-${year}-`));
    assert.equal(clearance2.controlNo, await expectedControlNo(`BC-${year}-`, 2));
    assert.equal(clearance.resident.name, 'Roberto M. Villanueva', 'snapshot of the printed name');
    assert.deepEqual(clearance.issuedBy, ISSUER);
  });

  it('repairs what an interrupted save left behind', async () => {
    // A create stopped after households.json was renamed but before residents.json was:
    // a new household whose head was never saved, and an old head replaced by that missing resident.
    const households = await readJson('households');
    households[0] = { ...households[0], headId: 'R-0099' };
    households.push({ id: 'HH-011', headId: 'R-0099', dateRegistered: '2026-12-04' });
    await writeFile(path.join(dataDir, 'households.json'), JSON.stringify(households));

    const summaries = await listHouseholdSummaries();
    assert.equal(summaries.find((household) => household.id === 'HH-001').headId, null, 'reads already show it repaired');
    assert.equal(summaries.some((household) => household.id === 'HH-011'), false);

    const { resident: created } = await createResident(resident({ householdId: 'HH-002' }));
    const saved = await readJson('households');
    assert.equal(saved.find((household) => household.id === 'HH-001').headId, null);
    assert.equal(saved.some((household) => household.id === 'HH-011'), false, 'the orphan household is gone');
    assert.equal(created.householdId, 'HH-002');
    assert.equal((await readJson('counters'))['HH-'], 11, 'its id stays used');
  });

  it('writes nothing when one of several files cannot be written', async () => {
    const before = await readJson('households');
    await assert.rejects(
      writeCollections([
        ['households', []],
        ['residents', [{ id: 'R-0001', big: 1n }]], // BigInt cannot be saved as JSON
      ]),
      TypeError,
    );
    assert.deepEqual(await readJson('households'), before);
    assert.deepEqual((await readdir(dataDir)).filter((file) => file.endsWith('.tmp')), []);
  });
});
