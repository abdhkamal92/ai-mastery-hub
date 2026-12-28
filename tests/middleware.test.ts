// @vitest-environment node
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { beforeAll, describe, expect, it, vi } from 'vitest';

declare const process: { env: Record<string, string | undefined> };

const ISS = 'https://p.supabase.co/auth/v1';
type Run = (r: Request) => Promise<Response>;
let run: Run;
let sign: (claims: Record<string, unknown>, exp?: string, key?: CryptoKey) => Promise<string>;
let otherKey: CryptoKey;

const req = (path: string, token?: string, headers: Record<string, string> = {}) =>
  run(new Request(`https://hub.test${path}`, { headers: { ...headers, ...(token ? { cookie: `x=1; aimh-token=${token}` } : {}) } }));
const passed = (r: Response) => r.headers.get('x-middleware-next') === '1';

beforeAll(async () => {
  const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true });
  otherKey = (await generateKeyPair('ES256')).privateKey;
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k', alg: 'ES256', use: 'sig' };
  vi.stubGlobal('fetch', async () => Response.json({ keys: [jwk] }));
  process.env.VITE_SUPABASE_URL = 'https://p.supabase.co';
  process.env.OWNER_EMAIL = 'Owner@example.com';
  sign = (claims, exp = '1h', key = privateKey) => new SignJWT(claims).setProtectedHeader({ alg: 'ES256', kid: 'k' }).setIssuer(ISS).setAudience('authenticated').setExpirationTime(exp).sign(key);
  run = (await import('../middleware')).default;
});

describe('site gate', () => {
  it('lets the owner in', async () => {
    const t = await sign({ email: 'owner@example.com' });
    expect(passed(await req('/', t))).toBe(true);
    expect(passed(await req('/lessons/ar/v01.ogg', t))).toBe(true);
  });
  it('keeps everyone else out', async () => {
    const f = '/lessons/ar/v01.ogg';
    for (const t of [undefined, 'junk', await sign({ email: 'x@example.com' }), await sign({}), await sign({ email: 'owner@example.com' }, '-2d'), await sign({ email: 'owner@example.com' }, '1h', otherKey)]) {
      expect((await req(f, t)).status).toBe(401);
    }
  });
  it('sends page visits to sign-in and remembers the page', async () => {
    const r = await req('/slides/a1.html?lang=ar', undefined, { accept: 'text/html' });
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('https://hub.test/login/?next=%2Fslides%2Fa1.html%3Flang%3Dar');
  });
  it('opens only the sign-in page itself', async () => {
    expect(passed(await req('/login/'))).toBe(true);
    expect(passed(await req('/login/assets/index-a1.js'))).toBe(true);
    for (const p of ['/login/../news.json', '/login/%2e%2e/news.json', '/login/..%2fnews.json', '//news.json', '/login/assets/..%2f..%2findex.html', '/favicon.svg/x']) expect(passed(await req(p))).toBe(false);
  });
  it('steps aside when SIGN_IN=off, and sends the old sign-in page home', async () => {
    process.env.SIGN_IN = 'off';
    try {
      expect(passed(await req('/'))).toBe(true);
      expect(passed(await req('/lessons/ar/v01.ogg'))).toBe(true);
      const r = await req('/login/', undefined, { accept: 'text/html' });
      expect(r.status).toBe(302);
      expect(r.headers.get('location')).toBe('https://hub.test/');
    } finally {
      delete process.env.SIGN_IN;
    }
    expect((await req('/lessons/ar/v01.ogg')).status).toBe(401);
  });
});
