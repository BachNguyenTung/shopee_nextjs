import React, {useCallback, useContext} from "react";
import {useDispatch} from "react-redux";
import {resetCart} from "@/redux/cartSlice";
import useGetUserByObserver from "@/hooks/useGetUserByObserver";
import useCheckPhotoURL from "@/hooks/useCheckPhotoURL";
import {useRouter} from "next/router";
import {createUserWithEmailAndPassword, signInWithEmailAndPassword} from "firebase/auth"
import {auth} from "@/configs/firebase";
import {setRememberMeCookie} from "@/lib/rememberMe";
import {createServerSession} from "@/lib/serverSession";

const UserContext = React.createContext();
export const useUserContext = () => {
  return useContext(UserContext);
};

// Helper to prepend API base URL if set
const getApiUrl = (path) => {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base) {
    // Remove trailing slash from base and leading slash from path
    return base.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
  }
  return path;
};

const UserProvider = ({ children }) => {
  const router = useRouter()
  const { user, userLoading } = useGetUserByObserver();
  const { checkingPhotoURL, isPhotoExist, setIsPhotoExist } =
    useCheckPhotoURL(user);
  const dispatch = useDispatch();
  const signOut = useCallback(async () => {
    dispatch(resetCart());
    await auth.signOut();
    const response = await fetch('/api/session-logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });
    window.location.href = '/'
  }, [dispatch, user]);

  const signIn = async ({ email, password, remember = false }) => {
    try {
      // Set before Firebase sign-in: the auth observer reads it as soon as the user appears
      setRememberMeCookie(remember);
      const { user: signedInUser } = await signInWithEmailAndPassword(auth, email, password);
      // Not left to the observer: it stays silent when the same account signs in again
      await createServerSession(signedInUser);
    } catch (e) {
      console.log(e)
    }

  };

  const register = ({ email, password }) => {
    // The register form has no "remember" box: keep new accounts signed in, as before
    setRememberMeCookie(true);
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const value = {
    user,
    userLoading,
    checkingPhotoURL,
    isPhotoExist,
    setIsPhotoExist,
    signIn,
    signOut,
    register,
  };
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export default UserProvider;
