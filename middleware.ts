import { next } from '@vercel/functions/middleware';
import { createRemoteJWKSet, jwtVerify } from 'jose';

declare const process: { env: Record<string, string | undefined> };

/**
 * Runs before every request on Vercel. Only the owner's valid Supabase sign-in gets past it, so pages,
 * scripts, audio, slides and PDFs are all private. If anything is not configured, nothing is served.
 *
 * SIGN_IN=off turns this gate off, for a project that Vercel Authentication already protects
 * (Settings → Deployment Protection → All Deployments). Leave the VITE_SUPABASE_* variables unset
 * then too, so the app stays local and never sends you to the sign-in page.
 */
const PUBLIC = /^\/(login\/(index\.html|assets\/[\w.-]+)?|favicon\.svg|icon-(192|512)\.png|manifest\.webmanifest)$/;

/** The page renews the sign-in hourly. This lets files load in the moments before it does, such as when a laptop wakes. */
const GRACE = 12 * 3600;

const base = (process.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const owner = (process.env.OWNER_EMAIL ?? '').trim().toLowerCase();
const keys = base ? createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`)) : null;

function cookie(request: Request, name: string): string {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}

async function reject(request: Request): Promise<string | null> {
  if (!keys || !owner) return 'not-configured';
  const token = cookie(request, 'aimh-token');
  if (!token) return 'signed-out';
  try {
    const { payload } = await jwtVerify(token, keys, { issuer: `${base}/auth/v1`, audience: 'authenticated', algorithms: ['ES256', 'RS256'], clockTolerance: GRACE });
    return String(payload.email ?? '').toLowerCase() === owner ? null : 'not-owner';
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    return code === 'ERR_JWT_EXPIRED' ? 'signed-out' : code.startsWith('ERR_JW') || code.startsWith('ERR_JOSE_ALG') ? 'bad-token' : 'auth-unreachable';
  }
}

export default async function middleware(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (process.env.SIGN_IN === 'off') return url.pathname.startsWith('/login/') ? Response.redirect(new URL('/', url), 302) : next();
  if (PUBLIC.test(url.pathname)) return next();
  const why = await reject(request);
  // The login page asks here whether the site will let it in, so it can explain a refusal instead of looping.
  if (url.pathname === '/login/check') return Response.json({ why }, { status: why ? 403 : 200, headers: { 'cache-control': 'no-store' } });
  if (!why) return next();
  const wantsPage = request.headers.get('sec-fetch-dest') === 'document' || (request.headers.get('accept') ?? '').includes('text/html');
  if (!wantsPage) return new Response('Sign in first.', { status: 401, headers: { 'cache-control': 'no-store' } });
  const to = new URL('/login/', url);
  if (url.pathname !== '/') to.searchParams.set('next', url.pathname + url.search);
  return new Response(null, { status: 302, headers: { location: to.toString(), 'cache-control': 'no-store' } });
}

export const config = { runtime: 'nodejs' };
