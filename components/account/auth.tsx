"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { loadProfile, type Profile } from "../../lib/account";
import { firebaseAuth, firebaseReady } from "../../lib/firebase";

type AuthState = { configured: boolean; ready: boolean; user: User | null; profile: Profile | null; setProfile: (profile: Profile) => void; refreshProfile: () => Promise<void>; signOut: () => Promise<void> };
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!firebaseReady);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  // Only the latest profile load is applied, so a slow first load can't overwrite a refresh.
  const loadId = useRef(0);

  useEffect(() => {
    if (!firebaseReady) return;
    return onAuthStateChanged(firebaseAuth(), async (next) => {
      const id = ++loadId.current;
      setUser(next);
      let loaded: Profile | null = null;
      if (next) { try { loaded = await loadProfile(next); } catch (error) { console.error("Could not load the account profile.", error); } }
      if (id !== loadId.current) return;
      setProfile(loaded);
      setReady(true);
    });
  }, []);

  const value = useMemo<AuthState>(() => ({
    configured: firebaseReady, ready, user, profile, setProfile,
    refreshProfile: async () => {
      const current = firebaseAuth().currentUser;
      if (!current) return;
      const id = ++loadId.current;
      try {
        const loaded = await loadProfile(current);
        if (id === loadId.current) { setProfile(loaded); setReady(true); }
      } catch (error) { console.error("Could not load the account profile.", error); }
    },
    signOut: () => signOut(firebaseAuth()),
  }), [ready, user, profile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}
