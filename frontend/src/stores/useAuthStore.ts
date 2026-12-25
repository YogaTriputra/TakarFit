import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
    id: string;
    email: string | null;
    name: string | null;
    isGuest: boolean;
}

interface AuthState {
    token: string | null;
    user: AuthUser | null;
    hasCompletedAssessment: boolean;
    initGuestSession: () => void;
    setSession: (
        token: string,
        user: AuthUser,
        hasCompletedAssessment: boolean,
    ) => void;
    markAssessmentDone: () => void;
    logout: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            token: null,
            user: null,
            hasCompletedAssessment: false,

            // Sementara pakai dummy guest lokal sebelum backend siap
            initGuestSession: () => {
                if (get().token) return;
                set({
                    token: "local-guest-token",
                    user: {
                        id: crypto.randomUUID(),
                        email: null,
                        name: "Tamu",
                        isGuest: true,
                    },
                    hasCompletedAssessment: false,
                });
            },

            setSession: (token, user, hasCompletedAssessment) =>
                set({ token, user, hasCompletedAssessment }),

            markAssessmentDone: () => set({ hasCompletedAssessment: true }),

            logout: () =>
                set({
                    token: null,
                    user: null,
                    hasCompletedAssessment: false,
                }),
        }),
        {
            name: "takarfit-auth",
        },
    ),
);
