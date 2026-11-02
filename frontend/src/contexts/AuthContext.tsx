"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { fetchApi, API_BASE_URL } from "@/lib/api";
import {
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
  clearAuthTokens,
} from "@/lib/cookies";

export interface UserProfile {
  role: string;
  organization: string;
  failed_login_attempts?: number;
  locked_until?: string | null;
  is_locked?: boolean;
  last_failed_login?: string | null;
  password_last_changed?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number | string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff?: boolean;
  is_superuser?: boolean;
  is_active?: boolean;
  project_count?: number;
  profile?: UserProfile;
  date_joined?: string;
  last_login?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<void>;
  signup: (signupData: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    role?: string;
    organization?: string;
  }) => Promise<void>;
  switchAccount: (targetUsername: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const userData = await fetchApi<User>("/api/accounts/me/");
      setUser(userData);
    } catch {
      clearAuthTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (usernameOrEmail: string, password: string) => {
    setIsLoading(true);
    try {
      const data = await fetchApi<{
        message: string;
        tokens: { access: string; refresh: string };
        user: User;
      }>("/api/accounts/login/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({
          username_or_email: usernameOrEmail,
          password,
        }),
      });

      setAccessToken(data.tokens.access);
      setRefreshToken(data.tokens.refresh);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (signupData: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    role?: string;
    organization?: string;
  }) => {
    setIsLoading(true);
    try {
      const data = await fetchApi<{
        message: string;
        tokens: { access: string; refresh: string };
        user: User;
      }>("/api/accounts/signup/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify(signupData),
      });

      setAccessToken(data.tokens.access);
      setRefreshToken(data.tokens.refresh);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const switchAccount = async (targetUsername: string) => {
    setIsLoading(true);
    try {
      const data = await fetchApi<{
        message: string;
        tokens: { access: string; refresh: string };
        user: User;
      }>("/api/accounts/switch/", {
        method: "POST",
        requiresAuth: false,
        body: JSON.stringify({ target_username: targetUsername }),
      });

      setAccessToken(data.tokens.access);
      setRefreshToken(data.tokens.refresh);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await fetch(`${API_BASE_URL}/api/accounts/logout/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh: refreshToken }),
        });
      } catch {
        // Ignore network logout error on client cleanup
      }
    }
    clearAuthTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        signup,
        switchAccount,
        logout,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
