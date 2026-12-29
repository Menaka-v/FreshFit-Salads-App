import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as api from '@/src/services/api';
import type { UserProfile, Membership } from '@/src/types';

interface AuthContextValue {
  user: UserProfile | null;
  membership: Membership | null;
  favoriteSaladIds: string[];
  loading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    dietaryPreferences?: string[];
    allergies?: string[];
    calorieGoal?: number;
  }) => Promise<{ user: UserProfile; needsEmailConfirmation: boolean }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  setMembership: React.Dispatch<React.SetStateAction<Membership | null>>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  toggleFavorite: (saladId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  membership: null,
  favoriteSaladIds: [],
  loading: true,
  login: async () => {
    throw new Error('AuthProvider not mounted');
  },
  register: async () => {
    throw new Error('AuthProvider not mounted');
  },
  logout: async () => {},
  refreshSession: async () => {},
  setMembership: () => {},
  setUser: () => {},
  toggleFavorite: async () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [favoriteSaladIds, setFavoriteSaladIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const session = await api.getCurrentSession();
      setUser(session.user);
      setMembership(session.membership);
      setFavoriteSaladIds(session.favoriteSaladIds);
    } catch {
      setUser(null);
      setMembership(null);
      setFavoriteSaladIds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();

    if (!api.supabase) return;
    const { data: subscription } = api.supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user || _event === 'SIGNED_OUT') {
        refreshSession();
      }
    });
    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [refreshSession]);

  const login = async (email: string, password: string) => {
    const profile = await api.signIn(email, password);
    await refreshSession();
    return profile;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    dietaryPreferences?: string[];
    allergies?: string[];
    calorieGoal?: number;
  }) => {
    const res = await api.signUp(payload);
    if (!res.needsEmailConfirmation) {
      await refreshSession();
    }
    return res;
  };

  const logout = async () => {
    await api.signOut();
    setUser(null);
    setMembership(null);
    setFavoriteSaladIds([]);
  };

  const toggleFavorite = async (saladId: string) => {
    if (!user) return false;
    const next = await api.toggleFavoriteSalad(user.id, saladId);
    setFavoriteSaladIds(next);
    return next.includes(saladId);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        membership,
        favoriteSaladIds,
        loading,
        login,
        register,
        logout,
        refreshSession,
        setMembership,
        setUser,
        toggleFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
