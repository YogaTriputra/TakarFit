import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { UpsertAssessmentDto } from './dto/upsert-assessment.dto';
import { calculateMetabolicPlan } from './metabolic-calculator';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertAssessment(userId: string, dto: UpsertAssessmentDto) {
    const plan = calculateMetabolicPlan({
      weightKg: dto.weightKg,
      heightCm: dto.heightCm,
      age: dto.age,
      gender: dto.gender,
      activityLevel: dto.activityLevel,
      targetWeightKg: dto.targetWeightKg,
    });

    const profile = await this.prisma.bodyProfile.upsert({
      where: { userId },
      create: {
        userId,
        weightKg: dto.weightKg,
        heightCm: dto.heightCm,
        age: dto.age,
        gender: dto.gender,
        activityLevel: dto.activityLevel,
        currentExerciseLevel: dto.currentExerciseLevel ?? null,
        physicalLimitations: dto.physicalLimitations,
        targetWeightKg: dto.targetWeightKg,
        bmr: plan.bmr,
        tdee: plan.tdee,
        dailyCalorieTarget: plan.dailyCalorieTarget,
        proteinTargetG: plan.proteinTargetG,
        carbsTargetG: plan.carbsTargetG,
        fatTargetG: plan.fatTargetG,
        fiberTargetG: plan.fiberTargetG,
      },
      update: {
        weightKg: dto.weightKg,
        heightCm: dto.heightCm,
        age: dto.age,
        gender: dto.gender,
        activityLevel: dto.activityLevel,
        currentExerciseLevel: dto.currentExerciseLevel ?? null,
        physicalLimitations: dto.physicalLimitations,
        targetWeightKg: dto.targetWeightKg,
        bmr: plan.bmr,
        tdee: plan.tdee,
        dailyCalorieTarget: plan.dailyCalorieTarget,
        proteinTargetG: plan.proteinTargetG,
        carbsTargetG: plan.carbsTargetG,
        fatTargetG: plan.fatTargetG,
        fiberTargetG: plan.fiberTargetG,
      },
    });

    return {
      ...profile,
      deficitPerDay: plan.deficitPerDay,
      estimatedWeeks: plan.estimatedWeeks,
      safetyWarning: plan.safetyWarning,
    };
  }

  async getProfile(userId: string) {
    const profile = await this.prisma.bodyProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Profil assessment belum diisi.');
    }

    const plan = calculateMetabolicPlan({
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      age: profile.age,
      gender: profile.gender,
      activityLevel: profile.activityLevel,
      targetWeightKg: profile.targetWeightKg,
    });

    return {
      ...profile,
      deficitPerDay: plan.deficitPerDay,
      estimatedWeeks: plan.estimatedWeeks,
      safetyWarning: plan.safetyWarning,
    };
  }
}