import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  formatLimitationLabels,
  toStringArray,
} from '../common/limitations';
import { PrismaService } from '../prisma/prisma.service';

export interface AnalyzedFoodItem {
  name: string;
  portionGrams: number;
  calories: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
  fiberG: number;
  micronutrients: {
    sodiumMg: number;
    sugarG: number;
    potassiumMg: number;
    calciumMg: number;
    ironMg: number;
  };
}

export interface AnalyzeFoodResult {
  isMock: boolean;
  summaryNote: string;
  items: AnalyzedFoodItem[];
}

export interface UploadedImageFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

function toSafeNumber(val: unknown, fallback = 0): number {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 10) / 10 : fallback;
}

@Injectable()
export class ScannerService {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private buildMockResult(note?: string): AnalyzeFoodResult {
    return {
      isMock: true,
      summaryNote: note?.trim()
        ? `Mode simulasi (AI_API_KEY belum diisi) dengan catatan: "${note.trim()}".`
        : 'Mode simulasi aktif karena AI_API_KEY belum diisi di backend/.env.',
      items: [
        {
          name: 'Nasi Putih',
          portionGrams: 150,
          calories: 195,
          carbsG: 42,
          proteinG: 4,
          fatG: 0.4,
          fiberG: 0.6,
          micronutrients: {
            sodiumMg: 2,
            sugarG: 0.1,
            potassiumMg: 53,
            calciumMg: 15,
            ironMg: 0.3,
          },
        },
        {
          name: 'Ayam Bakar Dada',
          portionGrams: 140,
          calories: 252,
          carbsG: 3,
          proteinG: 35,
          fatG: 11,
          fiberG: 0,
          micronutrients: {
            sodiumMg: 480,
            sugarG: 2,
            potassiumMg: 360,
            calciumMg: 20,
            ironMg: 1.4,
          },
        },
        {
          name: 'Lalapan & Sambal Terasi',
          portionGrams: 100,
          calories: 93,
          carbsG: 8,
          proteinG: 3,
          fatG: 5,
          fiberG: 4,
          micronutrients: {
            sodiumMg: 310,
            sugarG: 3.5,
            potassiumMg: 240,
            calciumMg: 38,
            ironMg: 1.1,
          },
        },
      ],
    };
  }

  async analyzeFoodImage(
    userId: string,
    file: UploadedImageFile | undefined,
    note?: string,
  ): Promise<AnalyzeFoodResult> {
    if (!file) {
      throw new BadRequestException('Foto makanan wajib diunggah.');
    }
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('File harus berupa gambar (JPG/PNG/WebP).');
    }

    const apiKey = this.configService.get<string>('AI_API_KEY')?.trim();
    if (!apiKey) {
      return this.buildMockResult(note);
    }

    const profile = await this.prisma.bodyProfile.findUnique({
      where: { userId },
      select: { physicalLimitations: true },
    });
    const limitationLabels = formatLimitationLabels(
      toStringArray(profile?.physicalLimitations),
    );

    const prompt = [
      'Kamu adalah ahli gizi Indonesia yang akurat dan realistis.',
      'Analisis foto makanan ini dan uraikan per komponen makanan yang terlihat.',
      note?.trim() ? `Catatan konteks porsi dari pengguna: "${note.trim()}".` : '',
      limitationLabels.length > 0
        ? `Kondisi kesehatan / batasan fisik pengguna: ${limitationLabels.join(', ')}. Jika ada bahan/bumbu pada makanan yang perlu diwaspadai untuk kondisi tersebut (misal tinggi natrium untuk hipertensi, pedas/asam untuk asam lambung), tuliskan catatan singkat yang sopan di summaryNote.`
        : '',
      'Kembalikan HANYA JSON valid dengan format persis berikut:',
      '{',
      '  "summaryNote": "ringkasan singkat makanan dalam bahasa Indonesia",',
      '  "items": [',
      '    {',
      '      "name": "Nama komponen makanan (Bahasa Indonesia)",',
      '      "portionGrams": 150,',
      '      "calories": 195,',
      '      "carbsG": 42,',
      '      "proteinG": 4,',
      '      "fatG": 0.5,',
      '      "fiberG": 1,',
      '      "micronutrients": {',
      '        "sodiumMg": 200,',
      '        "sugarG": 2,',
      '        "potassiumMg": 150,',
      '        "calciumMg": 25,',
      '        "ironMg": 1.2',
      '      }',
      '    }',
      '  ]',
      '}',
    ]
      .filter(Boolean)
      .join('\n');

    const models = [
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
    ];
    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: file.mimetype,
                data: file.buffer.toString('base64'),
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    let response: Response | null = null;
    let lastErrorStatus = 500;
    let lastErrorText = '';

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

      lastErrorStatus = attempt.status;
      lastErrorText = await attempt.text();

      // Coba model cadangan hanya untuk error sementara / model sibuk / tidak ditemukan
      if (![404, 429, 500, 503].includes(attempt.status)) {
        break;
      }
    }

    if (!response) {
      if (lastErrorStatus === 503 || lastErrorStatus === 429) {
        throw new BadGatewayException(
          'Server AI Vision sedang padat. Tunggu beberapa detik lalu klik Analisis Ulang.',
        );
      }
      throw new BadGatewayException(
        `Gagal memanggil AI Vision (${lastErrorStatus}): ${lastErrorText.slice(0, 180)}`,
      );
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new BadGatewayException('AI Vision tidak mengembalikan hasil.');
    }

    let parsed: { summaryNote?: unknown; items?: unknown[] };
    try {
      parsed = JSON.parse(rawText) as {
        summaryNote?: unknown;
        items?: unknown[];
      };
    } catch {
      throw new BadGatewayException('Format JSON dari AI Vision tidak valid.');
    }

    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    if (rawItems.length === 0) {
      throw new BadRequestException(
        'Tidak ada makanan yang terdeteksi pada foto. Coba foto ulang lebih jelas.',
      );
    }

    const items: AnalyzedFoodItem[] = rawItems.map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      const micros = (row.micronutrients ?? {}) as Record<string, unknown>;
      return {
        name:
          typeof row.name === 'string' && row.name.trim()
            ? row.name.trim()
            : 'Makanan',
        portionGrams: Math.max(1, toSafeNumber(row.portionGrams, 100)),
        calories: toSafeNumber(row.calories),
        carbsG: toSafeNumber(row.carbsG),
        proteinG: toSafeNumber(row.proteinG),
        fatG: toSafeNumber(row.fatG),
        fiberG: toSafeNumber(row.fiberG),
        micronutrients: {
          sodiumMg: toSafeNumber(micros.sodiumMg),
          sugarG: toSafeNumber(micros.sugarG),
          potassiumMg: toSafeNumber(micros.potassiumMg),
          calciumMg: toSafeNumber(micros.calciumMg),
          ironMg: toSafeNumber(micros.ironMg),
        },
      };
    });

    return {
      isMock: false,
      summaryNote:
        typeof parsed.summaryNote === 'string' && parsed.summaryNote.trim()
          ? parsed.summaryNote.trim()
          : `${items.length} komponen makanan terdeteksi.`,
      items,
    };
  }
}