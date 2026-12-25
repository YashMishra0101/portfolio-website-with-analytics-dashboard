import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = createContext({
  user: null,
  isMfaVerified: false,
  loading: true,
  refreshAuthState: async () => false,
});

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isMfaVerified, setIsMfaVerified] = useState(false);
  const [loading, setLoading] = useState(true);

  const resolveMfaState = useCallback(async (currentUser) => {
    if (!currentUser) {
      setIsMfaVerified(false);
      return false;
    }
    try {
      const tokenResult = await currentUser.getIdTokenResult();
      const verified = tokenResult.signInProvider === "custom";
      setIsMfaVerified(verified);
      return verified;
    } catch {
      setIsMfaVerified(false);
      return false;
    }
  }, []);

  const refreshAuthState = useCallback(async () => {
    const currentUser = auth.currentUser;
    setUser(currentUser ?? null);
    return resolveMfaState(currentUser);
  }, [resolveMfaState]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      setUser(currentUser ?? null);
      await resolveMfaState(currentUser);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [resolveMfaState]);

  return (
    <AuthContext.Provider value={{ user, isMfaVerified, loading, refreshAuthState }}>
      {children}
    </AuthContext.Provider>
  );
};
