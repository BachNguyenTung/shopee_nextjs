// "Ghi nhớ đăng nhập": a readable marker cookie the session cookie follows.
// Remembered → kept SESSION_MAX_AGE_SECONDS; not remembered → dropped when the browser closes.
// Value: "<1|0>.<expiry in ms>". The page cannot read the HttpOnly session cookie, so this is
// how it knows when the session has run out, also for a login without "remember".
export const REMEMBER_ME_COOKIE = 'remember_me';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

// Client only.
export const setRememberMeCookie = (remember: boolean) => {
  const maxAge = remember ? `; Max-Age=${SESSION_MAX_AGE_SECONDS}` : '';
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  const value = `${remember ? '1' : '0'}.${Date.now() + SESSION_MAX_AGE_SECONDS * 1000}`;
  document.cookie = `${REMEMBER_ME_COOKIE}=${value}${maxAge}; Path=/; SameSite=Lax${secure}`;
};

// Client and server.
export const isRemembered = (marker?: string) => marker?.split('.')[0] === '1';

// Client only. null when the login is over: the session ran out, or the browser
// was closed after a login without "remember".
export const getRememberMeCookie = (): boolean | null => {
  const marker = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${REMEMBER_ME_COOKIE}=`))
    ?.slice(REMEMBER_ME_COOKIE.length + 1);
  // A marker from before the expiry was added has none: NaN, so it still counts
  if (!marker || Number(marker.split('.')[1]) <= Date.now()) return null;
  return isRemembered(marker);
};
