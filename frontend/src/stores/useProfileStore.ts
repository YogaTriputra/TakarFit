import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  ActivityLevel,
  Gender,
  MetabolicResult,
  PhysicalLimitation,
} from "../features/assesment/utils/metabolicCalculator";

export interface BodyProfile extends MetabolicResult {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  physicalLimitations: PhysicalLimitation[];
  targetWeightKg: number;
}

interface ProfileState {
  profile: BodyProfile | null;
  setProfile: (profile: BodyProfile) => void;
  clearProfile: () => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: null,
      setProfile: (profile) => set({ profile }),
      clearProfile: () => set({ profile: null }),
    }),
    {
      name: "takarfit-profile",
    },
  ),
);
