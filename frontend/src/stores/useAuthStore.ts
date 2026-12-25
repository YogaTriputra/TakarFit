import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ApiError, apiFetch } from "../lib/api";
import { useProfileStore, type BodyProfile } from "./useProfileStore";

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  isGuest: boolean;
}

interface AuthResponse {
  token: string;
  user: AuthUser;
  hasCompletedAssessment: boolean;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  hasCompletedAssessment: boolean;
  isSyncing: boolean;
  initGuestSession: () => Promise<void>;
  claimAccount: (payload: {
    email: string;
    password: string;
    name?: string;
  }) => Promise<void>;
  login: (payload: { email: string; password: string }) => Promise<boolean>;
  syncSession: () => Promise<void>;
  markAssessmentDone: () => void;
  logout: () => void;
}

async function fetchAndStoreProfile(): Promise<void> {
  try {
    const profile = await apiFetch<BodyProfile>("/profile");
    useProfileStore.getState().setProfile(profile);
  } catch {
    // Jika profil belum ada, biarkan kosong
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      hasCompletedAssessment: false,
      isSyncing: false,

      initGuestSession: async () => {
        if (get().token) return;
        const res = await apiFetch<AuthResponse>("/auth/guest", {
          method: "POST",
        });
        set({
          token: res.token,
          user: res.user,
          hasCompletedAssessment: res.hasCompletedAssessment,
        });
      },

      claimAccount: async (payload) => {
        if (!get().token) {
          await get().initGuestSession();
        }
        const res = await apiFetch<AuthResponse>("/auth/claim", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        set({
          token: res.token,
          user: res.user,
          hasCompletedAssessment: res.hasCompletedAssessment,
        });
      },

      login: async (payload) => {
        const res = await apiFetch<AuthResponse>("/auth/login", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        set({
          token: res.token,
          user: res.user,
          hasCompletedAssessment: res.hasCompletedAssessment,
        });

        if (res.hasCompletedAssessment) {
          await fetchAndStoreProfile();
        } else {
          useProfileStore.getState().clearProfile();
        }

        return res.hasCompletedAssessment;
      },

      syncSession: async () => {
        const token = get().token;
        if (!token) return;

        set({ isSyncing: true });
        try {
          const res = await apiFetch<Omit<AuthResponse, "token">>("/auth/me");
          set({
            user: res.user,
            hasCompletedAssessment: res.hasCompletedAssessment,
          });
          if (res.hasCompletedAssessment) {
            await fetchAndStoreProfile();
          }
        } catch (err) {
          // Bersihkan token lama/tidak valid (termasuk "local-guest-token")
          if (err instanceof ApiError && err.status === 401) {
            get().logout();
          }
        } finally {
          set({ isSyncing: false });
        }
      },

      markAssessmentDone: () => set({ hasCompletedAssessment: true }),

      logout: () => {
        useProfileStore.getState().clearProfile();
        set({
          token: null,
          user: null,
          hasCompletedAssessment: false,
        });
      },
    }),
    {
      name: "takarfit-auth",
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        hasCompletedAssessment: state.hasCompletedAssessment,
      }),
    },
  ),
);