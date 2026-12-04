/** JSON error response: { error } plus an optional { errors: { field: message } } map. */
export function jsonError(status, message, fieldErrors) {
  const body = fieldErrors ? { error: message, errors: fieldErrors } : { error: message };
  return Response.json(body, { status });
}

/** 401 when nobody is signed in, 403 when the user's role is not `requiredRole`, otherwise null. */
export function accessError(user, requiredRole) {
  if (!user) return jsonError(401, 'You need to sign in first.');
  if (requiredRole && user.role !== requiredRole) {
    return jsonError(403, 'Your account is not allowed to do this.');
  }
  return null;
}

/** Parses a JSON object body. Returns null for invalid JSON or anything that is not an object. */
export async function readJsonBody(request) {
  try {
    const body = await request.json();
    return body !== null && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

// "application/json", optionally followed by parameters such as "; charset=utf-8".
const JSON_CONTENT_TYPE = /^application\/json\s*(;|$)/i;

/**
 * True when the browser says the request comes from this host. Browsers send Origin with every
 * POST, PUT and DELETE; Sec-Fetch-Site is the fallback. A request with neither header was not made
 * by a browser (for example curl), so it cannot be a forged request riding on a user's cookie.
 */
export function isSameOrigin(headers) {
  const origin = headers.get('origin');
  if (origin) {
    // X-Forwarded-Host is set by a reverse proxy; a web page cannot set it on a cross-site request.
    const host = (headers.get('x-forwarded-host') ?? headers.get('host') ?? '').split(',')[0].trim();
    try {
      return new URL(origin).host === host.toLowerCase();
    } catch {
      return false; // "null" (sandboxed frames, privacy redirects) or garbage
    }
  }
  const site = headers.get('sec-fetch-site');
  return !site || site === 'same-origin' || site === 'none';
}

/**
 * Cross-site request forgery check for API requests that change data. The SameSite=Lax session
 * cookie already stops other sites, but not other pages on the same site (another subdomain or
 * port). So the request must come from this host, and a body must be JSON: an HTML form cannot
 * send that, and a script on another origin cannot without a CORS preflight this API never allows.
 * Returns a 403 or 415 error response, or null when the request may go ahead.
 */
export function rejectCrossSiteRequest(request, { hasBody = true } = {}) {
  if (!isSameOrigin(request.headers)) {
    return jsonError(403, 'Requests from other sites are not allowed.');
  }
  if (hasBody && !JSON_CONTENT_TYPE.test(request.headers.get('content-type') ?? '')) {
    return jsonError(415, 'Send the request body as JSON (Content-Type: application/json).');
  }
  return null;
}

// Only the origin of this base matters: a target that resolves to any other origin is refused.
const REDIRECT_BASE = 'http://localhost';

/**
 * Only allows a path on this site ("/residents?purok=Purok+1"), so a crafted ?next= link cannot
 * send users elsewhere. Browsers drop tabs and newlines inside URLs and read "\" as "/", which is
 * how "/\t/evil.example" or "/\evil.example" turn into "//evil.example"; such characters are
 * refused, and the target must still be a path on the same origin once resolved.
 */
export function safeRedirectPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  // C0 and C1 control characters (tab, newline, ...) and backslashes never appear in our own paths.
  if (/[\u0000-\u001f\u007f-\u009f\\]/.test(value)) return '/';

  let url;
  try {
    url = new URL(value, REDIRECT_BASE);
  } catch {
    return '/';
  }
  const path = `${url.pathname}${url.search}${url.hash}`;
  // "/..//evil.example" resolves to the path "//evil.example", which a browser reads as another host.
  if (url.origin !== REDIRECT_BASE || path.startsWith('//')) return '/';
  return path;
}
