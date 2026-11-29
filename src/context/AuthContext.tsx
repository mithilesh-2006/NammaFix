import type { User } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  getModeratorAuthState,
  signInModerator,
  signOutModerator,
} from '../services/moderationService';

interface AuthContextValue {
  user: User | null;
  isModerator: boolean;
  role: 'moderator' | 'admin' | null;
  loading: boolean;
  authError: string | null;
  demoModeratorActive: boolean;
  setDemoModeratorActive: (active: boolean) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isModerator, setIsModerator] = useState(false);
  const [role, setRole] = useState<'moderator' | 'admin' | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [demoModeratorActive, setDemoModeratorActiveState] = useState(false);

  const refreshAuth = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setAuthError(null);
    try {
      const state = await getModeratorAuthState();
      setUser(state.user);
      setIsModerator(state.isModerator);
      setRole(state.role);
    } catch (err) {
      setUser(null);
      setIsModerator(false);
      setRole(null);
      setAuthError(
        err instanceof Error ? err.message : 'Unable to verify authentication session.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();

    if (!isSupabaseConfigured || !supabase) return;

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setIsModerator(false);
        setRole(null);
        setLoading(false);
        return;
      }
      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        refreshAuth();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [refreshAuth]);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    const state = await signInModerator(email, password);
    setUser(state.user);
    setIsModerator(state.isModerator);
    setRole(state.role);
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    if (!isSupabaseConfigured) {
      setDemoModeratorActiveState(false);
      return;
    }
    await signOutModerator();
    setUser(null);
    setIsModerator(false);
    setRole(null);
  }, []);

  const setDemoModeratorActive = useCallback((active: boolean) => {
    // Demo moderator mode is strictly disallowed when real Supabase is configured
    if (isSupabaseConfigured) return;
    setDemoModeratorActiveState(active);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isModerator,
      role,
      loading,
      authError,
      demoModeratorActive,
      setDemoModeratorActive,
      signIn,
      signOut,
      refreshAuth,
    }),
    [
      user,
      isModerator,
      role,
      loading,
      authError,
      demoModeratorActive,
      setDemoModeratorActive,
      signIn,
      signOut,
      refreshAuth,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
