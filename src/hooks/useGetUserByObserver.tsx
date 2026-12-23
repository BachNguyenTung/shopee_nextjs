import { useEffect, useState } from "react";
import { auth } from "@/configs/firebase";
import { signOut } from "@firebase/auth";
import { throttle } from "lodash";
import { getRememberMeCookie } from "@/lib/rememberMe";
import { createServerSession } from "@/lib/serverSession";

const useGetUserByObserver = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Throttle refresh to once every 10 seconds
    const throttledRefresh = throttle(createServerSession, 10000, { trailing: false });

    let isMounted = true;
    const unsubscribeUserObserver = auth.onAuthStateChanged(
      async (authUser) => {
        if (!isMounted) {
          return;
        }
        if (authUser) {
          // Firebase keeps the user across browser restarts; the marker cookie decides if they stay
          if (getRememberMeCookie() === null) {
            await signOut(auth); // fires this observer again with null, which clears the session
            return;
          }
          //user will log in or logged in
          // authUser.updateProfile({ photoURL: null }).then(() => {
          // });
          setUser(authUser);
          throttledRefresh(authUser);
          // cartItems = this.getCartItemsFromFirebase(authUser);
        } else {
          //user logged out
          console.log("No user logged in. Skipping session refresh.");
          throttledRefresh.cancel(); // a new login within 10 seconds must still get its session
          await fetch('/api/session-logout', {
            method: 'POST',
            credentials: 'include',
          });
          setUser(null);
        }
        setLoading(false);
      },
      (error) => {
        alert("Lỗi check user:" + error);
        setLoading(false);
      }
    );
    return () => {
      isMounted = false;
      unsubscribeUserObserver();
      throttledRefresh?.cancel();
    };
  }, []);

  // Firebase does not know when the session runs out, so an open page would keep showing the user
  useEffect(() => {
    if (!user) return;
    const reloadIfExpired = () => {
      if (getRememberMeCookie() !== null) return;
      clearInterval(timer);
      // After the reload the observer above signs out, and middleware moves /account to /login
      window.location.reload();
    };
    const timer = setInterval(reloadIfExpired, 1000);
    // Browsers slow timers down in hidden tabs: check at once when the user comes back
    document.addEventListener("visibilitychange", reloadIfExpired);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", reloadIfExpired);
    };
  }, [user]);

  return { user, userLoading: loading };
};
export default useGetUserByObserver;
