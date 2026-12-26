import { Injectable, NotFoundException } from '@nestjs/common';
import { ImpactLevel } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateFoodLogDto } from './dto/create-food-log.dto';
import type { ToggleWorkoutDto } from './dto/toggle-workout.dto';
import type { UpsertWeightDto } from './dto/upsert-weight.dto';

function resolveDateString(dateStr?: string): string {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  // Gunakan tanggal hari ini (WIB UTC+7) sebagai default
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return nowWib.toISOString().slice(0, 10);
}

function getMicroNumber(micros: unknown, key: string): number {
  if (!micros || typeof micros !== 'object' || Array.isArray(micros)) return 0;
  const val = (micros as Record<string, unknown>)[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
}

@Injectable()
export class TrackerService {
  constructor(private readonly prisma: PrismaService) {}

  async getDailyDashboard(userId: string, rawDate?: string) {
    const date = resolveDateString(rawDate);
    const targetDate = new Date(`${date}T00:00:00.000Z`);
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const jsDay = targetDate.getUTCDay();
    const dayOfWeek = jsDay === 0 ? 7 : jsDay;

    const fourteenDaysAgo = new Date(targetDate);
    fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

    const [profile, foods, schedules, workoutLogs, weightLogs, latestWeight] =
      await Promise.all([
        this.prisma.bodyProfile.findUnique({ where: { userId } }),
        this.prisma.foodLog.findMany({
          where: {
            userId,
            loggedAt: { gte: startOfDay, lte: endOfDay },
          },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.workoutSchedule.findMany({
          where: { userId, dayOfWeek, isActive: true },
          include: { exercise: true },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.workoutLog.findMany({
          where: { userId, loggedDate: targetDate },
        }),
        this.prisma.weightLog.findMany({
          where: {
            userId,
            loggedDate: { gte: fourteenDaysAgo, lte: targetDate },
          },
          orderBy: { loggedDate: 'asc' },
        }),
        this.prisma.weightLog.findFirst({
          where: { userId },
          orderBy: { loggedDate: 'desc' },
        }),
      ]);

    const completedScheduleIds = new Set(
      workoutLogs
        .map((log) => log.scheduleId)
        .filter((id): id is string => Boolean(id)),
    );

    const workouts = schedules.map((s) => {
      const matchedLog = workoutLogs.find((l) => l.scheduleId === s.id);
      return {
        scheduleId: s.id,
        exerciseId: s.exerciseId,
        name: s.exercise.name,
        metValue: s.exercise.metValue,
        durationMinutes: matchedLog?.durationMinutes ?? s.durationMinutes,
        estimatedCalories: matchedLog?.caloriesBurned ?? s.estimatedCalories,
        isLowImpact: s.exercise.impactLevel === ImpactLevel.LOW,
        completed: completedScheduleIds.has(s.id),
      };
    });

    const caloriesBurned = workouts
      .filter((w) => w.completed)
      .reduce((sum, w) => sum + w.estimatedCalories, 0);

    const foodSummary = foods.reduce(
      (acc, f) => ({
        caloriesIn: acc.caloriesIn + f.calories,
        proteinG: acc.proteinG + f.proteinG,
        carbsG: acc.carbsG + f.carbsG,
        fatG: acc.fatG + f.fatG,
        fiberG: acc.fiberG + f.fiberG,
        sodiumMg: acc.sodiumMg + getMicroNumber(f.micronutrients, 'sodiumMg'),
        sugarG: acc.sugarG + getMicroNumber(f.micronutrients, 'sugarG'),
      }),
      {
        caloriesIn: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        fiberG: 0,
        sodiumMg: 0,
        sugarG: 0,
      },
    );

    const dailyCalorieTarget = profile?.dailyCalorieTarget ?? 1900;
    const caloriesRemaining = Math.round(
      dailyCalorieTarget + caloriesBurned - foodSummary.caloriesIn,
    );

    return {
      date,
      dayOfWeek,
      profile: {
        dailyCalorieTarget,
        proteinTargetG: profile?.proteinTargetG ?? 120,
        carbsTargetG: profile?.carbsTargetG ?? 190,
        fatTargetG: profile?.fatTargetG ?? 55,
        fiberTargetG: profile?.fiberTargetG ?? 28,
        targetWeightKg: profile?.targetWeightKg ?? null,
        currentWeightKg: latestWeight?.weightKg ?? profile?.weightKg ?? null,
      },
      summary: {
        caloriesIn: Math.round(foodSummary.caloriesIn),
        caloriesBurned,
        caloriesRemaining,
        proteinG: Math.round(foodSummary.proteinG),
        carbsG: Math.round(foodSummary.carbsG),
        fatG: Math.round(foodSummary.fatG),
        fiberG: Math.round(foodSummary.fiberG),
        sodiumMg: Math.round(foodSummary.sodiumMg),
        sugarG: Math.round(foodSummary.sugarG),
      },
      foods: foods.map((f) => ({
        id: f.id,
        mealType: f.mealType,
        foodName: f.foodName,
        portionGrams: Math.round(f.portionGrams),
        calories: Math.round(f.calories),
        proteinG: Math.round(f.proteinG),
        carbsG: Math.round(f.carbsG),
        fatG: Math.round(f.fatG),
        fiberG: Math.round(f.fiberG),
        micronutrients: f.micronutrients,
      })),
      workouts,
      weightLogs: weightLogs.map((w) => ({
        date: w.loggedDate.toISOString().slice(0, 10),
        weightKg: w.weightKg,
      })),
    };
  }

  async toggleWorkout(userId: string, dto: ToggleWorkoutDto) {
    const date = resolveDateString(dto.date);
    const loggedDate = new Date(`${date}T00:00:00.000Z`);

    const schedule = await this.prisma.workoutSchedule.findFirst({
      where: { id: dto.scheduleId, userId },
    });
    if (!schedule) {
      throw new NotFoundException('Jadwal olahraga tidak ditemukan.');
    }

    const existing = await this.prisma.workoutLog.findFirst({
      where: { userId, scheduleId: schedule.id, loggedDate },
    });

    if (existing) {
      await this.prisma.workoutLog.delete({ where: { id: existing.id } });
      return { completed: false, date };
    }

    await this.prisma.workoutLog.create({
      data: {
        userId,
        scheduleId: schedule.id,
        exerciseId: schedule.exerciseId,
        loggedDate,
        durationMinutes: schedule.durationMinutes,
        caloriesBurned: schedule.estimatedCalories,
      },
    });

    return { completed: true, date };
  }

  async upsertWeight(userId: string, dto: UpsertWeightDto) {
    const date = resolveDateString(dto.date);
    const loggedDate = new Date(`${date}T00:00:00.000Z`);
    const roundedWeight = Number(dto.weightKg.toFixed(1));

    const entry = await this.prisma.weightLog.upsert({
      where: {
        userId_loggedDate: { userId, loggedDate },
      },
      create: {
        userId,
        weightKg: roundedWeight,
        loggedDate,
        note: dto.note ?? null,
      },
      update: {
        weightKg: roundedWeight,
        note: dto.note ?? null,
      },
    });

    return {
      date: entry.loggedDate.toISOString().slice(0, 10),
      weightKg: entry.weightKg,
    };
  }

  async createFoodLog(userId: string, dto: CreateFoodLogDto) {
    const date = resolveDateString(dto.loggedDate);
    const loggedAt = new Date(`${date}T12:00:00.000Z`);

    return this.prisma.foodLog.create({
      data: {
        userId,
        loggedAt,
        mealType: dto.mealType,
        foodName: dto.foodName.trim(),
        portionGrams: dto.portionGrams,
        calories: dto.calories,
        carbsG: dto.carbsG,
        proteinG: dto.proteinG,
        fatG: dto.fatG,
        fiberG: dto.fiberG ?? 0,
        micronutrients: dto.micronutrients ?? {},
        imageUrl: dto.imageUrl ?? null,
      },
    });
  }

  async deleteFoodLog(userId: string, id: string) {
    const existing = await this.prisma.foodLog.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Log makanan tidak ditemukan.');
    }

    await this.prisma.foodLog.delete({ where: { id } });
    return { deleted: true, id };
  }
}