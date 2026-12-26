import { ExerciseCategory, ImpactLevel, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const EXERCISES: Array<{
  slug: string;
  name: string;
  category: ExerciseCategory;
  metValue: number;
  impactLevel: ImpactLevel;
  contraindications: string[];
  description: string;
}> = [
  {
    slug: 'stretching-mobilitas',
    name: 'Stretching & Mobilitas Sendi',
    category: ExerciseCategory.MOBILITY,
    metValue: 2.3,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Peregangan ringan untuk meredakan kaku otot dan pemulihan aktif.',
  },
  {
    slug: 'yoga-pilates',
    name: 'Yoga / Pilates',
    category: ExerciseCategory.MOBILITY,
    metValue: 3.0,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Mobilitas sendi, fleksibilitas, kontrol napas, dan penguatan core.',
  },
  {
    slug: 'jalan-santai',
    name: 'Jalan Santai',
    category: ExerciseCategory.CARDIO,
    metValue: 3.3,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Langkah santai 4 km/jam yang mudah dilakukan setiap hari.',
  },
  {
    slug: 'tenis-meja',
    name: 'Tenis Meja / Pingpong',
    category: ExerciseCategory.CARDIO,
    metValue: 4.0,
    impactLevel: ImpactLevel.LOW,
    contraindications: ['WRIST_PAIN'],
    description: 'Latihan refleks dan kardio ringan tanpa hentakan berat di kaki.',
  },
  {
    slug: 'jalan-cepat',
    name: 'Jalan Cepat',
    category: ExerciseCategory.CARDIO,
    metValue: 4.3,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Ritme stabil 5,5 km/jam di permukaan datar, ramah sendi lutut.',
  },
  {
    slug: 'calisthenics-bodyweight',
    name: 'Calisthenics / Bodyweight (Push-up, Plank, Squat)',
    category: ExerciseCategory.STRENGTH,
    metValue: 4.8,
    impactLevel: ImpactLevel.MEDIUM,
    contraindications: ['WRIST_PAIN', 'KNEE_PAIN', 'SHOULDER_PAIN'],
    description: 'Latihan beban tubuh sendiri di rumah tanpa alat.',
  },
  {
    slug: 'elliptical-trainer',
    name: 'Elliptical Trainer',
    category: ExerciseCategory.CARDIO,
    metValue: 5.0,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Gerakan mengayuh mulus di gym tanpa benturan langsung ke lutut.',
  },
  {
    slug: 'gym-tubuh-atas',
    name: 'Gym / Latihan Beban (Tubuh Atas & Core)',
    category: ExerciseCategory.STRENGTH,
    metValue: 5.0,
    impactLevel: ImpactLevel.LOW,
    contraindications: ['SHOULDER_PAIN', 'WRIST_PAIN'],
    description: 'Fokus penguatan otot tubuh atas & core untuk menjaga massa otot saat defisit.',
  },
  {
    slug: 'gym-full-body',
    name: 'Gym / Latihan Beban (Full Body)',
    category: ExerciseCategory.STRENGTH,
    metValue: 5.5,
    impactLevel: ImpactLevel.MEDIUM,
    contraindications: ['LOWER_BACK', 'KNEE_PAIN', 'SHOULDER_PAIN', 'HYPERTENSION'],
    description: 'Latihan beban menyeluruh untuk meningkatkan massa otot dan metabolisme.',
  },
  {
    slug: 'bersepeda-statis',
    name: 'Bersepeda Statis',
    category: ExerciseCategory.CARDIO,
    metValue: 5.5,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Resistansi sedang dengan sadel ergonomis dan minim hentakan.',
  },
  {
    slug: 'badminton',
    name: 'Badminton',
    category: ExerciseCategory.CARDIO,
    metValue: 5.5,
    impactLevel: ImpactLevel.MEDIUM,
    contraindications: ['KNEE_PAIN', 'SHOULDER_PAIN', 'ANKLE_PAIN', 'WRIST_PAIN'],
    description: 'Kardio dinamis dengan perubahan arah cepat; perhatikan kondisi lutut.',
  },
  {
    slug: 'renang-gaya-bebas',
    name: 'Renang Gaya Bebas',
    category: ExerciseCategory.CARDIO,
    metValue: 5.8,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Nol beban impak pada lutut dan menjaga kapasitas kardio.',
  },
  {
    slug: 'naik-turun-tangga',
    name: 'Naik Turun Tangga / Stepper',
    category: ExerciseCategory.CARDIO,
    metValue: 6.0,
    impactLevel: ImpactLevel.MEDIUM,
    contraindications: ['KNEE_PAIN', 'ANKLE_PAIN'],
    description: 'Latihan kaki & kardio praktis yang efektif membakar kalori.',
  },
  {
    slug: 'senam-aerobik-zumba',
    name: 'Senam Aerobik / Zumba',
    category: ExerciseCategory.CARDIO,
    metValue: 6.5,
    impactLevel: ImpactLevel.MEDIUM,
    contraindications: ['KNEE_PAIN', 'ANKLE_PAIN', 'ASTHMA'],
    description: 'Kardio ritmis penuh gerak yang menyenangkan dan membakar energi tinggi.',
  },
  {
    slug: 'basket',
    name: 'Basket',
    category: ExerciseCategory.CARDIO,
    metValue: 6.5,
    impactLevel: ImpactLevel.HIGH,
    contraindications: ['KNEE_PAIN', 'ANKLE_PAIN', 'SHOULDER_PAIN', 'ASTHMA'],
    description: 'Olahraga tim dengan sprint dan lompatan berulang.',
  },
  {
    slug: 'bersepeda-outdoor',
    name: 'Bersepeda Outdoor',
    category: ExerciseCategory.CARDIO,
    metValue: 6.8,
    impactLevel: ImpactLevel.LOW,
    contraindications: ['LOWER_BACK'],
    description: 'Gowes santai hingga sedang (16–19 km/jam), ramah untuk sendi lutut.',
  },
  {
    slug: 'futsal-sepak-bola',
    name: 'Futsal / Sepak Bola',
    category: ExerciseCategory.CARDIO,
    metValue: 8.0,
    impactLevel: ImpactLevel.HIGH,
    contraindications: ['KNEE_PAIN', 'ANKLE_PAIN', 'ASTHMA', 'HYPERTENSION'],
    description: 'Sprint pendek dan manuver cepat dengan beban tinggi pada pergelangan kaki & lutut.',
  },
  {
    slug: 'jogging',
    name: 'Jogging',
    category: ExerciseCategory.CARDIO,
    metValue: 8.3,
    impactLevel: ImpactLevel.HIGH,
    contraindications: [
      'KNEE_PAIN',
      'LOWER_BACK',
      'ANKLE_PAIN',
      'ASTHMA',
      'HYPERTENSION',
    ],
    description: 'Pembakaran kalori tinggi dengan tekanan berulang pada sendi lutut dan punggung.',
  },
  {
    slug: 'lompat-tali-skipping',
    name: 'Lompat Tali (Skipping)',
    category: ExerciseCategory.CARDIO,
    metValue: 10.0,
    impactLevel: ImpactLevel.HIGH,
    contraindications: [
      'KNEE_PAIN',
      'ANKLE_PAIN',
      'LOWER_BACK',
      'ASTHMA',
      'HYPERTENSION',
    ],
    description: 'Pembakaran kalori sangat cepat dalam waktu singkat dengan beban impak tinggi.',
  },
  {
    slug: 'lari-interval',
    name: 'Lari Cepat / Interval (HIIT)',
    category: ExerciseCategory.CARDIO,
    metValue: 10.5,
    impactLevel: ImpactLevel.HIGH,
    contraindications: [
      'KNEE_PAIN',
      'LOWER_BACK',
      'ANKLE_PAIN',
      'ASTHMA',
      'HYPERTENSION',
    ],
    description: 'Intensitas maksimal untuk kebugaran jantung dan pembakaran kalori tinggi.',
  },
];

async function main() {
  for (const exercise of EXERCISES) {
    await prisma.exerciseCatalog.upsert({
      where: { slug: exercise.slug },
      update: exercise,
      create: exercise,
    });
  }
  console.log(`Seeded ${EXERCISES.length} exercises into ExerciseCatalog.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
