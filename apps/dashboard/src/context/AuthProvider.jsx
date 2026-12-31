import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

const INITIAL_SESSION = { user: null, status: "restoring" };
const INVALID_SESSION_ERRORS = new Set([
  "auth/user-disabled",
  "auth/user-token-expired",
  "auth/invalid-user-token",
  "auth/user-not-found",
]);

const AuthContext = createContext({
  ...INITIAL_SESSION,
  isMfaVerified: false,
  refreshAuthState: async () => false,
});

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(INITIAL_SESSION);
  const verificationId = useRef(null);

  const refreshAuthState = useCallback(async () => {
    const requestId = Symbol("auth check");
    verificationId.current = requestId;
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setSession({ user: null, status: "signed-out" });
      return false;
    }

    setSession((previous) => {
      if (previous.status === "restoring" || (previous.status === "unavailable" && previous.user === currentUser)) {
        return previous;
      }
      return { user: currentUser, status: "checking" };
    });

    let status;
    try {
      const tokenResult = await currentUser.getIdTokenResult();
      status = tokenResult.signInProvider === "custom" ? "verified" : "unverified";
    } catch (error) {
      status = INVALID_SESSION_ERRORS.has(error?.code) ? "invalid" : "unavailable";
    }

    // An older check must not restore access or dismiss a newer session.
    if (requestId !== verificationId.current || auth.currentUser !== currentUser) return false;
    setSession({ user: currentUser, status });
    return status === "verified";
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      void refreshAuthState();
    });

    return () => {
      verificationId.current = null;
      unsubscribe();
    };
  }, [refreshAuthState]);

  return (
    <AuthContext.Provider value={{ ...session, isMfaVerified: session.status === "verified", refreshAuthState }}>
      {children}
    </AuthContext.Provider>
  );
};
