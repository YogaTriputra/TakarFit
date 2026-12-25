export type Gender = "MALE" | "FEMALE";
export type ActivityLevel = "SEDENTARY" | "LIGHT" | "MODERATE" | "ACTIVE";
export type PhysicalLimitation = "KNEE_PAIN" | "LOWER_BACK" | "SHOULDER_PAIN";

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
  const weightKg = Math.max(35, input.weightKg || 74);
  const heightCm = Math.max(120, input.heightCm || 170);
  const age = Math.max(15, input.age || 29);
  const targetWeightKg = Math.max(35, input.targetWeightKg || 67);

  const baseBmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = Math.round(input.gender === "MALE" ? baseBmr + 5 : baseBmr - 161);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activityLevel]);

  const safeFloor = input.gender === "MALE" ? 1500 : 1200;
  let dailyCalorieTarget = Math.max(tdee - 450, safeFloor);
  let safetyWarning: string | null = null;

  const heightM = heightCm / 100;
  const targetBmi = targetWeightKg / (heightM * heightM);

  if (targetBmi < 18.5) {
    safetyWarning =
      "Target BB berada di bawah batas BMI sehat (18,5). Disarankan menaikkan target agar tetap aman.";
  } else if (targetWeightKg >= weightKg) {
    dailyCalorieTarget = tdee;
    safetyWarning =
      "Target BB sama atau lebih tinggi dari BB saat ini—kalori disetel ke level maintenance (TDEE).";
  }

  const deficitPerDay = Math.max(tdee - dailyCalorieTarget, 0);
  const referenceWeight = Math.min(weightKg, targetWeightKg);
  const proteinTargetG = Math.round(referenceWeight * 1.6);
  const fatTargetG = Math.round((dailyCalorieTarget * 0.25) / 9);
  const remainingCalories = Math.max(
    dailyCalorieTarget - proteinTargetG * 4 - fatTargetG * 9,
    0,
  );
  const carbsTargetG = Math.round(remainingCalories / 4);

  const weightToLose = weightKg - targetWeightKg;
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
    fiberTargetG: input.gender === "MALE" ? 30 : 25,
    estimatedWeeks,
    safetyWarning,
  };
}
