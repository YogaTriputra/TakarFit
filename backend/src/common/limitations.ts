export const LIMITATION_LABELS: Record<string, string> = {
  KNEE_PAIN: 'Nyeri Lutut',
  LOWER_BACK: 'Punggung Bawah',
  SHOULDER_PAIN: 'Cedera Bahu',
  ANKLE_PAIN: 'Cedera Pergelangan Kaki',
  WRIST_PAIN: 'Nyeri Pergelangan Tangan',
  ASTHMA: 'Asma / Napas Pendek',
  HYPERTENSION: 'Hipertensi / Jantung',
};

export function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

export function formatLimitationLabels(limitations: string[]): string[] {
  return limitations.map((code) => LIMITATION_LABELS[code] ?? code);
}

export function getCustomLimitations(limitations: string[]): string[] {
  return limitations.filter((code) => !(code in LIMITATION_LABELS));
}
