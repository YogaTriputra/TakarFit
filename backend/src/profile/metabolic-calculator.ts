import { ActivityLevel, Gender } from '@prisma/client';

export interface MetabolicInput {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  targetWeightKg: number;
}

export interface MetabolicResult {
  bmr: number;
  tdee: number;
  dailyCalorieTarget: number;
  deficitPerDay: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  fiberTargetG: number;
  estimatedWeeks: number | null;
  safetyWarning: string | null;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
};

export function calculateMetabolicPlan(input: MetabolicInput): MetabolicResult {
  const baseBmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  const bmr = Math.round(
    input.gender === Gender.MALE ? baseBmr + 5 : baseBmr - 161,
  );
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activityLevel]);

  const safeFloor = input.gender === Gender.MALE ? 1500 : 1200;
  let dailyCalorieTarget = Math.max(tdee - 450, safeFloor);
  let safetyWarning: string | null = null;

  const heightM = input.heightCm / 100;
  const targetBmi = input.targetWeightKg / (heightM * heightM);

  if (targetBmi < 18.5) {
    safetyWarning =
      'Target BB berada di bawah batas BMI sehat (18,5). Disarankan menaikkan target agar tetap aman.';
  } else if (input.targetWeightKg >= input.weightKg) {
    dailyCalorieTarget = tdee;
    safetyWarning =
      'Target BB sama atau lebih tinggi dari BB saat ini—kalori disetel ke level maintenance (TDEE).';
  }

  const deficitPerDay = Math.max(tdee - dailyCalorieTarget, 0);
  const referenceWeight = Math.min(input.weightKg, input.targetWeightKg);
  const proteinTargetG = Math.round(referenceWeight * 1.6);
  const fatTargetG = Math.round((dailyCalorieTarget * 0.25) / 9);
  const remainingCalories = Math.max(
    dailyCalorieTarget - proteinTargetG * 4 - fatTargetG * 9,
    0,
  );
  const carbsTargetG = Math.round(remainingCalories / 4);

  const weightToLose = input.weightKg - input.targetWeightKg;
  const estimatedWeeks =
    weightToLose > 0 && deficitPerDay > 0
      ? Math.ceil((weightToLose * 7700) / (deficitPerDay * 7))
      : null;

  return {
    bmr,
    tdee,
    dailyCalorieTarget,
    deficitPerDay,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    fiberTargetG: input.gender === Gender.MALE ? 30 : 25,
    estimatedWeeks,
    safetyWarning,
  };
}