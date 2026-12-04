// Minimal JSON-file storage. Each collection is one file in data/<name>.json.
// The working files are not kept in git: on first use they are created from the demo data in data/seed/.
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SEED_DIR = path.join(DATA_DIR, 'seed');
const SEEDED_COLLECTIONS = ['residents', 'households', 'certificates', 'users'];
// counters.json (last id number handed out per prefix, see lib/ids.js) appears with the first change.
const COLLECTIONS = [...SEEDED_COLLECTIONS, 'counters'];

function collectionPath(name) {
  if (!COLLECTIONS.includes(name)) throw new Error(`Unknown collection "${name}"`);
  return path.join(DATA_DIR, `${name}.json`);
}

let dataFilesReady;

/** On first use, copies every missing working file from data/seed/. Existing files are never touched. */
function ensureDataFiles() {
  dataFilesReady ??= Promise.all(
    SEEDED_COLLECTIONS.map((name) =>
      copyFile(path.join(SEED_DIR, `${name}.json`), collectionPath(name), constants.COPYFILE_EXCL).catch(
        (error) => {
          if (error.code !== 'EEXIST') throw error;
        },
      ),
    ),
  ).catch((error) => {
    dataFilesReady = undefined; // try again on the next read
    throw error;
  });
  return dataFilesReady;
}

export async function readCollection(name) {
  const file = collectionPath(name);
  await ensureDataFiles();
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    // No counters yet: first run, or data saved by a version without them.
    if (name === 'counters' && error.code === 'ENOENT') return {};
    throw error;
  }
}

// Windows can briefly lock a file that another request is reading (EPERM/EBUSY),
// so the rename is retried a few times before giving up.
async function renameWithRetry(from, to, attempts = 5) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await rename(from, to);
    } catch (error) {
      const retryable = error.code === 'EPERM' || error.code === 'EBUSY';
      if (!retryable || attempt === attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 20 * attempt));
    }
  }
}

/**
 * Saves several collections as one change; `changes` is a list of [name, records] pairs.
 * Every collection is first written to a temporary file, and only when all of them are written
 * are they renamed over the originals, in the order given. A rename replaces a file in one step,
 * so no JSON file is ever half-written, and a failure while writing (a full disk, a value that
 * cannot be saved) changes nothing at all. Only a crash between two renames can leave the files
 * out of step; the stores order their writes and repair such links on the next change.
 */
export async function writeCollections(changes) {
  const staged = [];
  try {
    for (const [name, records] of changes) {
      const target = collectionPath(name);
      const temp = `${target}.${randomUUID()}.tmp`;
      staged.push({ temp, target });
      await writeFile(temp, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
    }
    for (const { temp, target } of staged) await renameWithRetry(temp, target);
  } catch (error) {
    // Already renamed files are gone from their temporary names, so only leftovers are removed.
    await Promise.all(staged.map(({ temp }) => unlink(temp).catch(() => {})));
    throw error;
  }
}

let writeQueue = Promise.resolve();

/**
 * Runs `task` only after every previously queued task has finished, so two requests can never
 * interleave their read-modify-write steps and overwrite each other's changes.
 */
export function withWriteLock(task) {
  const result = writeQueue.then(task);
  writeQueue = result.catch(() => {});
  return result;
}
