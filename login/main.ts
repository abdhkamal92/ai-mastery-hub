import { createClient, type Session } from '@supabase/supabase-js';
import { CLOUD_KEY, CLOUD_URL, cloudEnabled, setTokenCookie } from '../src/lib/cloudConfig';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const button = $<HTMLButtonElement>('go');
const say = (t: string) => { $('msg').textContent = t; };

const WHY: Record<string, string> = {
  'not-configured': 'The site is missing a setting in Vercel. Check VITE_SUPABASE_URL and OWNER_EMAIL, then redeploy.',
  'not-owner': 'This account is not the owner of the site. Check OWNER_EMAIL in Vercel.',
  'bad-token': 'The site could not verify this sign-in. In Supabase, open JWT signing keys and switch from the legacy secret to an ES256 key.',
  'auth-unreachable': 'Supabase is not answering. A free project pauses after a week without use: open the Supabase dashboard and restore it.',
};

function destination(): string {
  const raw = new URLSearchParams(location.search).get('next') ?? '/';
  const url = new URL(raw, location.origin);
  return url.origin === location.origin ? url.pathname + url.search + location.hash : `/${location.hash}`;
}

async function enter(s: Session) {
  setTokenCookie(s.access_token, s.expires_at);
  const r = await fetch('/login/check', { cache: 'no-store' });
  if (r.ok) return location.replace(destination());
  const { why } = (await r.json().catch(() => ({}))) as { why?: string };
  setTokenCookie(null);
  say(WHY[why ?? ''] ?? 'Sign in again to continue.');
}

const busy = (on: boolean) => { button.disabled = on; button.textContent = on ? 'Signing in…' : 'Sign in'; };

if (!cloudEnabled) {
  button.disabled = true;
  say('The site is missing a setting in Vercel. Add VITE_SUPABASE_URL and VITE_SUPABASE_KEY, then redeploy.');
} else {
  const auth = createClient(CLOUD_URL, CLOUD_KEY).auth;
  const fail = (e: unknown) => {
    const m = (e as Error).message ?? '';
    say(/fetch|network/i.test(m) ? WHY['auth-unreachable'] : m);
  };
  // Already signed in on this device: the session renews itself and goes straight in.
  busy(true);
  auth.getSession().then(({ data }) => (data.session ? enter(data.session) : undefined)).catch(fail).finally(() => busy(false));
  $<HTMLFormElement>('form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    busy(true);
    say('');
    auth.signInWithPassword({ email: $<HTMLInputElement>('email').value.trim(), password: $<HTMLInputElement>('password').value })
      .then(({ data, error }) => { if (error) throw error; return enter(data.session); })
      .catch(fail)
      .finally(() => busy(false));
  });
}
