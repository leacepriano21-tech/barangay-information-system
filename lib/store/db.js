// Minimal JSON-file storage. Each collection is one array in data/<name>.json.
import { randomUUID } from 'node:crypto';
import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const COLLECTIONS = ['residents', 'households', 'certificates', 'users'];

function collectionPath(name) {
  if (!COLLECTIONS.includes(name)) throw new Error(`Unknown collection "${name}"`);
  return path.join(DATA_DIR, `${name}.json`);
}

export async function readCollection(name) {
  return JSON.parse(await readFile(collectionPath(name), 'utf8'));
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
 * Writes atomically: the data goes to a temporary file that is then renamed over the original,
 * so a crash mid-write can never leave a half-written JSON file behind.
 */
export async function writeCollection(name, records) {
  const target = collectionPath(name);
  const temp = `${target}.${randomUUID()}.tmp`;
  await writeFile(temp, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
  try {
    await renameWithRetry(temp, target);
  } catch (error) {
    await unlink(temp).catch(() => {});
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
