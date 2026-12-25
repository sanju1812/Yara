"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Ride, User } from "@/types";
import { api } from "@/lib/api";

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  activeRide: Ride | null;
  authModalOpen: boolean;
  toasts: ToastItem[];
  setAuthModalOpen: (open: boolean) => void;
  setActiveRide: (ride: Ride | null) => void;
  refreshUser: () => Promise<void>;
  refreshActiveRide: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; phone: string; password: string }) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
  notify: (message: string, type?: "success" | "error" | "info") => void;
  dismissToast: (id: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: "success" | "error" | "info" = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const refreshActiveRide = useCallback(async () => {
    if (!localStorage.getItem("yara_token")) {
      setActiveRide(null);
      return;
    }
    try {
      const { ride } = await api.getActiveRide();
      setActiveRide(ride);
    } catch {
      // ignore background poll errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("yara_token");
    if (!token) {
      setUser(null);
      setActiveRide(null);
      setLoading(false);
      return;
    }
    try {
      const { user: fetched } = await api.getMe();
      setUser(fetched);
      const { ride } = await api.getActiveRide();
      setActiveRide(ride);
    } catch {
      localStorage.removeItem("yara_token");
      setUser(null);
      setActiveRide(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token, user: loggedIn } = await api.login({ email, password });
      localStorage.setItem("yara_token", token);
      setUser(loggedIn);
      setAuthModalOpen(false);
      notify(`Welcome back, ${loggedIn.name.split(" ")[0]}!`, "success");
      await refreshActiveRide();
    },
    [notify, refreshActiveRide]
  );

  const register = useCallback(
    async (payload: { name: string; email: string; phone: string; password: string }) => {
      const { token, user: created } = await api.register(payload);
      localStorage.setItem("yara_token", token);
      setUser(created);
      setAuthModalOpen(false);
      notify("Account created! ₹250 welcome bonus added to your wallet.", "success");
      await refreshActiveRide();
    },
    [notify, refreshActiveRide]
  );

  const demoLogin = useCallback(async () => {
    const { token, user: demo } = await api.demoLogin();
    localStorage.setItem("yara_token", token);
    setUser(demo);
    setAuthModalOpen(false);
    notify(`Signed in as demo rider ${demo.name}`, "success");
    await refreshActiveRide();
  }, [notify, refreshActiveRide]);

  const logout = useCallback(() => {
    localStorage.removeItem("yara_token");
    setUser(null);
    setActiveRide(null);
    notify("Signed out successfully", "info");
  }, [notify]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        activeRide,
        authModalOpen,
        toasts,
        setAuthModalOpen,
        setActiveRide,
        refreshUser,
        refreshActiveRide,
        login,
        register,
        demoLogin,
        logout,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
