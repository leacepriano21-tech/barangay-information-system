import { readCollection } from './db.js';

/** Case-insensitive lookup. Returns the full user record (including passwordHash) or null. */
export async function findUserByUsername(username) {
  const users = await readCollection('users');
  const wanted = username.toLowerCase();
  return users.find((user) => user.username.toLowerCase() === wanted) ?? null;
}
