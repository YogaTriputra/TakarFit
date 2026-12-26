import { BadRequestException, Injectable } from '@nestjs/common';
import { ImpactLevel } from '@prisma/client';
import {
  formatLimitationLabels,
  getCustomLimitations,
  toStringArray,
} from '../common/limitations';
import { PrismaService } from '../prisma/prisma.service';
import type { SaveScheduleDto } from './dto/save-schedule.dto';

function calculateCalories(
  metValue: number,
  weightKg: number,
  durationMinutes: number,
): number {
  return Math.round(metValue * weightKg * (durationMinutes / 60));
}

@Injectable()
export class WorkoutsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getUserProfileContext(userId: string) {
    const profile = await this.prisma.bodyProfile.findUnique({
      where: { userId },
    });
    return {
      weightKg: profile?.weightKg ?? 70,
      limitations: toStringArray(profile?.physicalLimitations),
    };
  }

  private evaluateSafety(
    schedules: Array<{
      dayOfWeek: number;
      exercise: {
        name: string;
        impactLevel: ImpactLevel;
        contraindications: unknown;
      };
    }>,
    limitations: string[],
  ) {
    const warnings: string[] = [];

    // 1. Cek kecocokan kontraindikasi dengan keluhan fisik user
    const riskyNames = new Set<string>();
    for (const item of schedules) {
      const contras = toStringArray(item.exercise.contraindications);
      const matched = contras.filter((c) => limitations.includes(c));
      if (matched.length > 0 && !riskyNames.has(item.exercise.name)) {
        riskyNames.add(item.exercise.name);
        const labels = formatLimitationLabels(matched).join(', ');
        warnings.push(
          `${item.exercise.name} kurang disarankan untuk keluhan ${labels}. Pertimbangkan opsi Low-Impact seperti Renang, Jalan Cepat, atau Bersepeda Statis.`,
        );
      }
    }

    const customLimitations = getCustomLimitations(limitations);
    if (customLimitations.length > 0 && schedules.length > 0) {
      warnings.push(
        `Kamu mencatat kondisi khusus (${customLimitations.join(', ')}). Pastikan seluruh gerakan terasa nyaman dan konsultasikan ke Coach Takar bila perlu penyesuaian.`,
      );
    }

    // 2. Cek jeda pemulihan (rest day)
    const activeDays = Array.from(
      new Set(schedules.map((s) => s.dayOfWeek)),
    ).sort((a, b) => a - b);

    let maxConsecutiveActive = 0;
    let streak = 0;
    let prevDay = -1;
    for (const day of activeDays) {
      streak = day === prevDay + 1 ? streak + 1 : 1;
      maxConsecutiveActive = Math.max(maxConsecutiveActive, streak);
      prevDay = day;
    }

    const intenseDays = Array.from(
      new Set(
        schedules
          .filter((s) => s.exercise.impactLevel !== ImpactLevel.LOW)
          .map((s) => s.dayOfWeek),
      ),
    ).sort((a, b) => a - b);

    let maxConsecutiveIntense = 0;
    streak = 0;
    prevDay = -1;
    for (const day of intenseDays) {
      streak = day === prevDay + 1 ? streak + 1 : 1;
      maxConsecutiveIntense = Math.max(maxConsecutiveIntense, streak);
      prevDay = day;
    }

    let recoverySafe = true;
    if (activeDays.length >= 7) {
      recoverySafe = false;
      warnings.push(
        'Jadwal penuh 7 hari tanpa hari istirahat. Sisipkan minimal 1 hari pemulihan agar otot dan sendi pulih.',
      );
    } else if (maxConsecutiveIntense >= 2) {
      recoverySafe = false;
      warnings.push(
        'Terdeteksi latihan impact sedang/tinggi berturut-turut. Beri jeda 1 hari pemulihan atau ganti salah satunya dengan Low-Impact.',
      );
    } else if (maxConsecutiveActive >= 5) {
      recoverySafe = false;
      warnings.push(
        'Ada 5+ hari latihan berturut-turut tanpa jeda. Pertimbangkan membagi hari istirahat di tengah minggu.',
      );
    }

    return {
      activeDayCount: activeDays.length,
      recoverySafe,
      warnings,
    };
  }

  async getCatalog(userId: string) {
    const [{ weightKg, limitations }, exercises] = await Promise.all([
      this.getUserProfileContext(userId),
      this.prisma.exerciseCatalog.findMany({
        orderBy: [{ impactLevel: 'asc' }, { metValue: 'asc' }],
      }),
    ]);

    return {
      weightKg,
      limitations,
      exercises: exercises.map((ex) => {
        const contras = toStringArray(ex.contraindications);
        const matchedLimitations = contras.filter((c) =>
          limitations.includes(c),
        );
        return {
          ...ex,
          contraindications: contras,
          isRisky: matchedLimitations.length > 0,
          matchedLimitations,
          caloriesPer30Min: calculateCalories(ex.metValue, weightKg, 30),
        };
      }),
    };
  }

  async getSchedule(userId: string) {
    const [{ weightKg, limitations }, schedules] = await Promise.all([
      this.getUserProfileContext(userId),
      this.prisma.workoutSchedule.findMany({
        where: { userId, isActive: true },
        include: { exercise: true },
        orderBy: [{ dayOfWeek: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    const weeklyCalories = schedules.reduce(
      (sum, item) => sum + item.estimatedCalories,
      0,
    );
    const safety = this.evaluateSafety(schedules, limitations);

    return {
      weightKg,
      limitations,
      weeklyCalories,
      ...safety,
      items: schedules.map((item) => {
        const contras = toStringArray(item.exercise.contraindications);
        const matched = contras.filter((c) => limitations.includes(c));
        return {
          id: item.id,
          exerciseId: item.exerciseId,
          dayOfWeek: item.dayOfWeek,
          durationMinutes: item.durationMinutes,
          estimatedCalories: item.estimatedCalories,
          isRisky: matched.length > 0,
          exercise: {
            id: item.exercise.id,
            slug: item.exercise.slug,
            name: item.exercise.name,
            category: item.exercise.category,
            metValue: item.exercise.metValue,
            impactLevel: item.exercise.impactLevel,
            description: item.exercise.description,
          },
        };
      }),
    };
  }

  async saveSchedule(userId: string, dto: SaveScheduleDto) {
    const { weightKg } = await this.getUserProfileContext(userId);
    const exerciseIds = Array.from(
      new Set(dto.items.map((item) => item.exerciseId)),
    );

    const catalogRows =
      exerciseIds.length > 0
        ? await this.prisma.exerciseCatalog.findMany({
            where: { id: { in: exerciseIds } },
          })
        : [];
    const catalogMap = new Map(catalogRows.map((ex) => [ex.id, ex]));

    for (const item of dto.items) {
      if (!catalogMap.has(item.exerciseId)) {
        throw new BadRequestException(
          `Olahraga dengan ID ${item.exerciseId} tidak ditemukan.`,
        );
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.workoutSchedule.deleteMany({
        where: { userId },
      });

      if (dto.items.length > 0) {
        await tx.workoutSchedule.createMany({
          data: dto.items.map((item) => {
            const exercise = catalogMap.get(item.exerciseId)!;
            return {
              userId,
              exerciseId: item.exerciseId,
              dayOfWeek: item.dayOfWeek,
              durationMinutes: item.durationMinutes,
              estimatedCalories: calculateCalories(
                exercise.metValue,
                weightKg,
                item.durationMinutes,
              ),
              isActive: true,
            };
          }),
        });
      }
    });

    return this.getSchedule(userId);
  }
}