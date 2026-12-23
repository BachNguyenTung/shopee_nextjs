import { signOut, User } from 'firebase/auth';
import { auth } from '@/configs/firebase';
import { getRememberMeCookie, setRememberMeCookie } from '@/lib/rememberMe';

const requestSession = async (user: User) => {
  try {
    const idToken = await user.getIdToken(true);
    const csrfResponse = await fetch('/api/csrf-token');
    const csrfToken = await csrfResponse.json();
    const response = await fetch('/api/session-login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken, csrfToken }),
      credentials: 'include',
    });
    if (!response.ok) {
      console.warn('Creating the server session failed:', response.status);
      return;
    }
    // Restart the marker's countdown now that the session's has restarted
    const remember = getRememberMeCookie();
    if (remember !== null) setRememberMeCookie(remember);
  } catch (error) {
    await signOut(auth);
    console.warn('Error creating the server session:', error);
  }
};

let pending: { uid: string; request: Promise<void> } | null = null;

// Trades the Firebase login for the server's `session` cookie.
// Two callers need it: the auth observer (page load, register) and signIn, because Firebase
// does not notify the observer when the same account signs in again. On a fresh login both
// ask at once, so calls made while one is in flight share its request.
export const createServerSession = (user: User): Promise<void> => {
  if (pending?.uid === user.uid) return pending.request;

  const current = {
    uid: user.uid,
    request: requestSession(user).finally(() => {
      if (pending === current) pending = null;
    }),
  };
  pending = current;
  return current.request;
};
