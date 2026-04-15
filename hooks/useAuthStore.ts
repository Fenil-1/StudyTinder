"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { IUser } from "@/types";

interface AuthState {
  user: IUser | null;
  token: string | null;
  setAuth: (user: IUser, token: string) => void;
  updateUser: (user: Partial<IUser>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      updateUser: (partial) =>
        set((state) => ({ user: state.user ? { ...state.user, ...partial } : null })),
      logout: () => set({ user: null, token: null }),
    }),
    { name: "studysync-auth" }
  )
);
