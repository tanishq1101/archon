import { createContext, useContext, useEffect, useMemo } from "react";
import { useAuth as useClerkAuth, useUser, useClerk } from "@clerk/react";
import { setTokenGetter } from "@/lib/api";
import { DEMO_MODE, DEMO_TOKEN } from "@/lib/env";

const AuthContext = createContext(null);

function ClerkAuthBridge({ children }) {
  const { isLoaded, getToken } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const clerk = useClerk();

  useEffect(() => {
    // Tokens are minted per request and kept in memory only.
    setTokenGetter(() => getToken());
  }, [getToken]);

  const value = useMemo(
    () => ({
      loading: !isLoaded,
      demo: false,
      user: clerkUser
        ? {
            id: clerkUser.id,
            name: clerkUser.fullName || clerkUser.username || "Operator",
            email: clerkUser.primaryEmailAddress?.emailAddress || "",
            avatar: clerkUser.imageUrl,
          }
        : null,
      signOut: () => clerk.signOut({ redirectUrl: "/" }),
    }),
    [isLoaded, clerkUser, clerk],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function DemoAuthProvider({ children }) {
  useEffect(() => {
    setTokenGetter(async () => DEMO_TOKEN);
  }, []);
  const value = useMemo(
    () => ({
      loading: false,
      demo: true,
      user: { id: "demo", name: "Demo Operator", email: "local workspace", avatar: null },
      signOut: () => window.location.assign("/"),
    }),
    [],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }) {
  return DEMO_MODE ? <DemoAuthProvider>{children}</DemoAuthProvider> : <ClerkAuthBridge>{children}</ClerkAuthBridge>;
}

export const useAuth = () => useContext(AuthContext);
