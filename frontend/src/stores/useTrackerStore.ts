import { create } from "zustand";
import { persist } from "zustand/middleware";

export type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";

export interface FoodLogItem {
  id: string;
  loggedDate: string; // YYYY-MM-DD
  mealType: MealType;
  foodName: string;
  portionGrams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sodiumMg: number;
  sugarG: number;
}

export interface TodayWorkoutItem {
  id: string;
  name: string;
  durationMinutes: number;
  estimatedCalories: number;
  isLowImpact: boolean;
  completed: boolean;
}

export interface WeightLogEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

interface TrackerState {
  foodLogs: FoodLogItem[];
  todayWorkouts: TodayWorkoutItem[];
  weightLogs: WeightLogEntry[];
  addFoodLog: (item: Omit<FoodLogItem, "id" | "loggedDate">) => void;
  removeFoodLog: (id: string) => void;
  toggleWorkoutCompleted: (id: string) => void;
  addWeightLog: (weightKg: number) => void;
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getPastIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

const INITIAL_FOODS: FoodLogItem[] = [
  {
    id: "seed-food-1",
    loggedDate: getTodayIso(),
    mealType: "BREAKFAST",
    foodName: "Telur Rebus (2 butir) & Roti Gandum",
    portionGrams: 180,
    calories: 320,
    proteinG: 20,
    carbsG: 32,
    fatG: 12,
    fiberG: 4,
    sodiumMg: 340,
    sugarG: 3,
  },
  {
    id: "seed-food-2",
    loggedDate: getTodayIso(),
    mealType: "LUNCH",
    foodName: "Nasi Merah, Ayam Bakar Dada & Lalapan",
    portionGrams: 340,
    calories: 460,
    proteinG: 38,
    carbsG: 52,
    fatG: 9,
    fiberG: 6,
    sodiumMg: 510,
    sugarG: 4,
  },
];

const INITIAL_WORKOUTS: TodayWorkoutItem[] = [
  {
    id: "seed-workout-1",
    name: "Jalan Cepat",
    durationMinutes: 35,
    estimatedCalories: 190,
    isLowImpact: true,
    completed: false,
  },
];

const INITIAL_WEIGHTS: WeightLogEntry[] = [
  { date: getPastIso(12), weightKg: 75.2 },
  { date: getPastIso(9), weightKg: 74.9 },
  { date: getPastIso(6), weightKg: 74.6 },
  { date: getPastIso(3), weightKg: 74.3 },
  { date: getTodayIso(), weightKg: 74.0 },
];

export const useTrackerStore = create<TrackerState>()(
  persist(
    (set) => ({
      foodLogs: INITIAL_FOODS,
      todayWorkouts: INITIAL_WORKOUTS,
      weightLogs: INITIAL_WEIGHTS,

      addFoodLog: (item) =>
        set((state) => ({
          foodLogs: [
            ...state.foodLogs,
            {
              ...item,
              id: crypto.randomUUID(),
              loggedDate: getTodayIso(),
            },
          ],
        })),

      removeFoodLog: (id) =>
        set((state) => ({
          foodLogs: state.foodLogs.filter((f) => f.id !== id),
        })),

      toggleWorkoutCompleted: (id) =>
        set((state) => ({
          todayWorkouts: state.todayWorkouts.map((w) =>
            w.id === id ? { ...w, completed: !w.completed } : w,
          ),
        })),

      addWeightLog: (weightKg) =>
        set((state) => {
          const today = getTodayIso();
          const filtered = state.weightLogs.filter((w) => w.date !== today);
          return {
            weightLogs: [...filtered, { date: today, weightKg }].sort((a, b) =>
              a.date.localeCompare(b.date),
            ),
          };
        }),
    }),
    {
      name: "takarfit-tracker",
    },
  ),
);
