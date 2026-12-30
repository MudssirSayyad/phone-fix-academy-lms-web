'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { repositories } from '@/services/repositories';
import { getDataSourceMode } from '@/services/firebase/config';
import type { AdminUser, DataSourceMode } from '@/types';

interface AuthContextValue {
  admin: AdminUser | null;
  isLoading: boolean;
  mode: DataSourceMode;
  signIn: (email: string, password: string) => Promise<AdminUser>;
  signOut: () => Promise<void>;
  updateProfile: (displayName: string) => Promise<AdminUser>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const mode = getDataSourceMode();

  useEffect(() => {
    const unsubscribe = repositories.auth.onAuthStateChanged((user) => {
      setAdmin(user);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const loggedIn = await repositories.auth.signIn(email, password);
    setAdmin(loggedIn);
    return loggedIn;
  };

  const signOut = async () => {
    await repositories.auth.signOut();
    setAdmin(null);
  };

  const updateProfile = async (displayName: string) => {
    const updated = await repositories.auth.updateProfile(displayName);
    setAdmin(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{ admin, isLoading, mode, signIn, signOut, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AuthProvider');
  }
  return ctx;
}
