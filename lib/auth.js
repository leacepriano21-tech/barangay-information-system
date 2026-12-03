// Server-side session helpers for pages and route handlers.
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ROLES } from './constants.js';
import { jsonError } from './http.js';
import { SESSION_COOKIE, SESSION_MAX_AGE, getSessionSecret, signSession, verifySession } from './session.js';

/** The signed-in user for the current request, or null. */
export async function getSessionUser() {
  const cookieStore = await cookies();
  return verifySession(cookieStore.get(SESSION_COOKIE)?.value, getSessionSecret());
}

/** For pages: returns the signed-in user or redirects to the login page. */
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}

/**
 * For route handlers: returns { user } when the request is allowed,
 * otherwise { response } holding a 401 (not signed in) or 403 (wrong role) error.
 */
export async function authorize(requiredRole) {
  const user = await getSessionUser();
  if (!user) return { response: jsonError(401, 'You need to sign in first.') };
  if (requiredRole && user.role !== requiredRole) {
    return { response: jsonError(403, 'Your account is not allowed to do this.') };
  }
  return { user };
}

export function isAdmin(user) {
  return user?.role === ROLES.ADMIN;
}

/** Sets the signed session cookie. `secure` follows the request protocol so plain-HTTP localhost still works. */
export async function startSession(request, user) {
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? '';
  const isHttps = request.nextUrl.protocol === 'https:' || forwardedProto.startsWith('https');

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signSession(user, getSessionSecret()), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
