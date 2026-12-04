import { startSession } from '@/lib/auth';
import { jsonError, readJsonBody, rejectCrossSiteRequest } from '@/lib/http';
import { hashPassword, verifyPassword } from '@/lib/password';
import { findUserByUsername } from '@/lib/store/users';

// An unknown username is still checked against a throwaway hash,
// so the response time does not reveal which usernames exist.
let decoyHash;
function getDecoyHash() {
  decoyHash ??= hashPassword('decoy-password-for-unknown-users');
  return decoyHash;
}

export async function POST(request) {
  // Also stops another site from signing a visitor in to an account of its choosing.
  const forged = rejectCrossSiteRequest(request);
  if (forged) return forged;

  const body = await readJsonBody(request);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!username || !password) return jsonError(400, 'Enter your username and password.');

  const user = await findUserByUsername(username);
  const passwordMatches = await verifyPassword(password, user?.passwordHash ?? (await getDecoyHash()));
  if (!user || !passwordMatches) return jsonError(401, 'Incorrect username or password.');

  await startSession(request, user);
  return Response.json({ user: { username: user.username, name: user.name, role: user.role } });
}
