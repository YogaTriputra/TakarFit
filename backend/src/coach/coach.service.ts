import {
  BadGatewayException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatRole, ImpactLevel, MealType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ApplyWorkoutSwapDto } from './dto/apply-workout-swap.dto';

export interface SuggestedMeal {
  name: string;
  portionGrams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  mealType: MealType;
}

export interface SuggestedWorkoutSwap {
  exerciseId: string;
  exerciseName: string;
  durationMinutes: number;
  estimatedCalories: number;
  reason: string;
}

const LIMITATION_LABELS: Record<string, string> = {
  KNEE_PAIN: 'Nyeri Lutut',
  LOWER_BACK: 'Punggung Bawah',
  SHOULDER_PAIN: 'Cedera Bahu',
};

function getTodayWibInfo() {
  const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const dateStr = nowWib.toISOString().slice(0, 10);
  const jsDay = nowWib.getUTCDay();
  const dayOfWeek = jsDay === 0 ? 7 : jsDay;
  return {
    dateStr,
    dayOfWeek,
    startOfDay: new Date(`${dateStr}T00:00:00.000Z`),
    endOfDay: new Date(`${dateStr}T23:59:59.999Z`),
  };
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

@Injectable()
export class CoachService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  private async buildUserContext(userId: string) {
    const { dayOfWeek, startOfDay, endOfDay } = getTodayWibInfo();

    const [profile, foodsToday, schedulesToday, catalog] = await Promise.all([
      this.prisma.bodyProfile.findUnique({ where: { userId } }),
      this.prisma.foodLog.findMany({
        where: { userId, loggedAt: { gte: startOfDay, lte: endOfDay } },
      }),
      this.prisma.workoutSchedule.findMany({
        where: { userId, dayOfWeek, isActive: true },
        include: { exercise: true },
      }),
      this.prisma.exerciseCatalog.findMany({
        orderBy: [{ impactLevel: 'asc' }, { metValue: 'asc' }],
      }),
    ]);

    const caloriesIn = Math.round(
      foodsToday.reduce((sum, f) => sum + f.calories, 0),
    );
    const proteinIn = Math.round(
      foodsToday.reduce((sum, f) => sum + f.proteinG, 0),
    );
    const targetCalories = profile?.dailyCalorieTarget ?? 1900;
    const targetProtein = profile?.proteinTargetG ?? 120;
    const limitations = toStringArray(profile?.physicalLimitations);

    return {
      dayOfWeek,
      weightKg: profile?.weightKg ?? 70,
      targetCalories,
      caloriesIn,
      caloriesRemaining: Math.max(0, targetCalories - caloriesIn),
      targetProtein,
      proteinRemainingG: Math.max(0, targetProtein - proteinIn),
      limitations,
      limitationLabels: limitations.map(
        (code) => LIMITATION_LABELS[code] ?? code,
      ),
      foodsToday: foodsToday.map((f) => ({
        foodName: f.foodName,
        calories: Math.round(f.calories),
        proteinG: Math.round(f.proteinG),
      })),
      workoutsToday: schedulesToday.map((w) => ({
        scheduleId: w.id,
        exerciseId: w.exerciseId,
        name: w.exercise.name,
        durationMinutes: w.durationMinutes,
        estimatedCalories: w.estimatedCalories,
      })),
      safeCatalog: catalog.filter((ex) => {
        const contras = toStringArray(ex.contraindications);
        return (
          ex.impactLevel === ImpactLevel.LOW &&
          !contras.some((c) => limitations.includes(c))
        );
      }),
    };
  }

  private buildFallbackResponse(
    message: string,
    ctx: Awaited<ReturnType<CoachService['buildUserContext']>>,
  ): {
    reply: string;
    suggestedMeals: SuggestedMeal[];
    suggestedWorkoutSwap: SuggestedWorkoutSwap | null;
  } {
    const lower = message.toLowerCase();
    if (
      lower.includes('pegal') ||
      lower.includes('lutut') ||
      lower.includes('jadwal') ||
      lower.includes('olahraga')
    ) {
      const alt =
        ctx.safeCatalog.find((e) => e.slug === 'gym-tubuh-atas') ??
        ctx.safeCatalog[0];
      const estimatedCalories = alt
        ? Math.round(alt.metValue * ctx.weightKg * (30 / 60))
        : 180;

      return {
        reply:
          'Jangan dipaksakan ya. Untuk menjaga pembakaran kalori tanpa membebani sendi yang pegal, sebaiknya tukar sesi hari ini ke latihan Low-Impact yang aman.',
        suggestedMeals: [],
        suggestedWorkoutSwap: alt
          ? {
              exerciseId: alt.id,
              exerciseName: alt.name,
              durationMinutes: 30,
              estimatedCalories,
              reason: 'Low impact & ramah sendi',
            }
          : null,
      };
    }

    return {
      reply: `Sisa kalorimu hari ini sekitar ${ctx.caloriesRemaining} kkal dengan kebutuhan protein tersisa ${ctx.proteinRemainingG} g. Ini dua pilihan menu realistis yang tinggi protein dan aman untuk defisitmu:`,
      suggestedMeals: [
        {
          name: 'Pepes Ikan Kembung & Tahu Kukus',
          portionGrams: 260,
          calories: Math.min(460, Math.max(280, ctx.caloriesRemaining)),
          proteinG: 36,
          carbsG: 16,
          fatG: 18,
          fiberG: 3,
          mealType: MealType.DINNER,
        },
        {
          name: 'Dada Ayam Panggang & Brokoli',
          portionGrams: 240,
          calories: Math.min(420, Math.max(250, ctx.caloriesRemaining)),
          proteinG: 40,
          carbsG: 14,
          fatG: 12,
          fiberG: 4,
          mealType: MealType.DINNER,
        },
      ],
      suggestedWorkoutSwap: null,
    };
  }

  async getContextAndHistory(userId: string) {
    const [context, messages] = await Promise.all([
      this.buildUserContext(userId),
      this.prisma.chatMessage.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        take: 40,
      }),
    ]);

    return {
      context: {
        targetCalories: context.targetCalories,
        caloriesRemaining: context.caloriesRemaining,
        proteinRemainingG: context.proteinRemainingG,
        limitationLabels: context.limitationLabels,
        workoutsToday: context.workoutsToday,
      },
      messages,
    };
  }

  async sendMessage(userId: string, userMessage: string) {
    const ctx = await this.buildUserContext(userId);

    await this.prisma.chatMessage.create({
      data: {
        userId,
        role: ChatRole.USER,
        content: userMessage.trim(),
      },
    });

    const apiKey = this.configService.get<string>('AI_API_KEY')?.trim();
    let assistantPayload: {
      reply: string;
      suggestedMeals: SuggestedMeal[];
      suggestedWorkoutSwap: SuggestedWorkoutSwap | null;
    };

    if (!apiKey) {
      assistantPayload = this.buildFallbackResponse(userMessage, ctx);
    } else {
      const catalogText = ctx.safeCatalog
        .map(
          (e) =>
            `- id="${e.id}" | nama="${e.name}" | MET=${e.metValue} | impact=${e.impactLevel}`,
        )
        .join('\n');

      const systemPrompt = [
        'Kamu adalah Coach Takar, asisten nutrisi & kebugaran berbasis sains dalam Bahasa Indonesia yang realistis, suportif, dan anti-gimmick.',
        'Jangan pernah menyarankan diet ekstrem atau olahraga high-impact jika bertentangan dengan keluhan fisik user.',
        `Konteks user saat ini:`,
        `- Berat badan: ${ctx.weightKg} kg`,
        `- Target kalori harian: ${ctx.targetCalories} kkal | Masuk hari ini: ${ctx.caloriesIn} kkal | Sisa kalori: ${ctx.caloriesRemaining} kkal`,
        `- Target protein: ${ctx.targetProtein} g | Sisa protein: ${ctx.proteinRemainingG} g`,
        `- Batasan fisik: ${ctx.limitationLabels.length > 0 ? ctx.limitationLabels.join(', ') : 'Tidak ada'}`,
        `- Makanan hari ini: ${ctx.foodsToday.length > 0 ? ctx.foodsToday.map((f) => `${f.foodName} (${f.calories} kkal)`).join(', ') : 'Belum ada'}`,
        `- Agenda latihan hari ini: ${ctx.workoutsToday.length > 0 ? ctx.workoutsToday.map((w) => `${w.name} (${w.durationMinutes} mnt)`).join(', ') : 'Hari pemulihan'}`,
        `Katalog latihan aman untuk user (gunakan UUID id persis jika menyarankan ganti jadwal):`,
        catalogText || '- Tidak ada',
        'Kembalikan HANYA JSON valid dengan format:',
        '{',
        '  "reply": "jawaban ringkas, empatik, dan berbasis sains",',
        '  "suggestedMeals": [ { "name": "...", "portionGrams": 250, "calories": 420, "proteinG": 38, "carbsG": 20, "fatG": 14, "fiberG": 4, "mealType": "DINNER" } ],',
        '  "suggestedWorkoutSwap": { "exerciseId": "UUID", "exerciseName": "...", "durationMinutes": 30, "estimatedCalories": 185, "reason": "..." }',
        '}',
        'Isi suggestedMeals hanya jika user meminta ide/substitusi makanan (jika tidak, isi []). Isi suggestedWorkoutSwap hanya jika user mengeluh pegal/sakit atau meminta ganti jadwal olahraga (jika tidak, isi null).',
      ].join('\n');

      const models = [
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-2.0-flash',
      ];
      const requestBody = JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${systemPrompt}\n\nPertanyaan user: ${userMessage}` },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      let response: Response | null = null;
      let lastStatus = 500;
      for (const model of models) {
        const attempt = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: requestBody,
          },
        );
        if (attempt.ok) {
          response = attempt;
          break;
        }
        lastStatus = attempt.status;
        if (![404, 429, 500, 503].includes(attempt.status)) break;
      }

      if (!response) {
        throw new BadGatewayException(
          `Coach Takar sedang sibuk (${lastStatus}). Coba kirim ulang sebentar lagi.`,
        );
      }

      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        assistantPayload = this.buildFallbackResponse(userMessage, ctx);
      } else {
        try {
          const parsed = JSON.parse(rawText) as {
            reply?: unknown;
            suggestedMeals?: SuggestedMeal[];
            suggestedWorkoutSwap?: SuggestedWorkoutSwap | null;
          };
          const validIds = new Set(ctx.safeCatalog.map((e) => e.id));
          const swap =
            parsed.suggestedWorkoutSwap &&
            validIds.has(parsed.suggestedWorkoutSwap.exerciseId)
              ? parsed.suggestedWorkoutSwap
              : null;

          assistantPayload = {
            reply:
              typeof parsed.reply === 'string' && parsed.reply.trim()
                ? parsed.reply.trim()
                : 'Berikut saran yang aman untuk kondisimu hari ini.',
            suggestedMeals: Array.isArray(parsed.suggestedMeals)
              ? parsed.suggestedMeals.slice(0, 3)
              : [],
            suggestedWorkoutSwap: swap,
          };
        } catch {
          assistantPayload = {
            reply: rawText,
            suggestedMeals: [],
            suggestedWorkoutSwap: null,
          };
        }
      }
    }

    const savedAssistant = await this.prisma.chatMessage.create({
      data: {
        userId,
        role: ChatRole.ASSISTANT,
        content: assistantPayload.reply,
        contextSnapshot: {
          suggestedMeals: assistantPayload.suggestedMeals,
          suggestedWorkoutSwap: assistantPayload.suggestedWorkoutSwap,
        } as object,
      },
    });

    return savedAssistant;
  }

  async applyWorkoutSwap(userId: string, dto: ApplyWorkoutSwapDto) {
    const { dayOfWeek } = getTodayWibInfo();
    const [profile, exercise] = await Promise.all([
      this.prisma.bodyProfile.findUnique({ where: { userId } }),
      this.prisma.exerciseCatalog.findUnique({ where: { id: dto.exerciseId } }),
    ]);

    if (!exercise) {
      throw new NotFoundException('Olahraga pengganti tidak ditemukan.');
    }

    const weightKg = profile?.weightKg ?? 70;
    const estimatedCalories = Math.round(
      exercise.metValue * weightKg * (dto.durationMinutes / 60),
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.workoutSchedule.deleteMany({
        where: { userId, dayOfWeek },
      });
      await tx.workoutSchedule.create({
        data: {
          userId,
          exerciseId: exercise.id,
          dayOfWeek,
          durationMinutes: dto.durationMinutes,
          estimatedCalories,
          isActive: true,
        },
      });
    });

    return {
      applied: true,
      dayOfWeek,
      exerciseName: exercise.name,
      durationMinutes: dto.durationMinutes,
      estimatedCalories,
    };
  }

  async clearHistory(userId: string) {
    await this.prisma.chatMessage.deleteMany({ where: { userId } });
    return { cleared: true };
  }
}