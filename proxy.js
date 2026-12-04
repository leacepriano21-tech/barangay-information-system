// Runs before every matched request (Next.js 16 renamed "middleware" to "proxy").
// It turns away requests without a valid session. It is the first line of defence only: route
// handlers check the session and role themselves, and pages read data through lib/dal.js.
// "next/server.js" (with the extension) so node:test can load this file without a bundler.
import { NextResponse } from 'next/server.js';
import { SESSION_COOKIE, getSessionSecret, verifySession } from './lib/session.js';

const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/auth/logout']);

export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const user = verifySession(request.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());

  if (PUBLIC_PATHS.has(pathname)) {
    if (user && pathname === '/login') return NextResponse.redirect(new URL('/', request.url));
    return NextResponse.next();
  }

  if (user) return NextResponse.next();

  if (pathname.startsWith('/api/')) {
    return Response.json({ error: 'You need to sign in first.' }, { status: 401 });
  }

  const loginUrl = new URL('/login', request.url);
  if (pathname !== '/') loginUrl.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Everything except Next.js build assets and the app icon.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};
