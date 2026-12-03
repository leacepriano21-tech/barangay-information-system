/** JSON error response: { error } plus an optional { errors: { field: message } } map. */
export function jsonError(status, message, fieldErrors) {
  const body = fieldErrors ? { error: message, errors: fieldErrors } : { error: message };
  return Response.json(body, { status });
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

/** Only allows same-site paths ("/residents"), so a crafted ?next= link cannot send users elsewhere. */
export function safeRedirectPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/';
  if (value.startsWith('//') || value.startsWith('/\\')) return '/';
  return value;
}
