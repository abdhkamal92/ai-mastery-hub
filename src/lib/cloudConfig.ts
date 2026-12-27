/** Set only in the hosted build (see docs/web-deploy.md). Without them the app stays fully local, as on Android. */
export const CLOUD_URL: string = import.meta.env.VITE_SUPABASE_URL ?? '';
export const CLOUD_KEY: string = import.meta.env.VITE_SUPABASE_KEY ?? '';
export const cloudEnabled = !!CLOUD_URL && !!CLOUD_KEY;

/** Read by middleware.ts on every request, so signed-out visitors get no page, script or audio. */
export const TOKEN_COOKIE = 'aimh-token';

/** Outlives the token by the same 12 hours of grace that middleware.ts allows. */
export function setTokenCookie(token: string | null, expiresAt?: number) {
  const maxAge = token ? Math.max(0, Math.floor((expiresAt ?? 0) - Date.now() / 1000 + 12 * 3600)) : 0;
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${TOKEN_COOKIE}=${token ?? ''}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}
