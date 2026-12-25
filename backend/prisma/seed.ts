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
    slug: 'renang-gaya-bebas',
    name: 'Renang Gaya Bebas',
    category: ExerciseCategory.CARDIO,
    metValue: 5.8,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Nol beban impak pada lutut dan menjaga kapasitas kardio.',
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
    slug: 'bersepeda-statis',
    name: 'Bersepeda Statis',
    category: ExerciseCategory.CARDIO,
    metValue: 5.5,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Resistansi sedang dengan sadel ergonomis dan minim hentakan.',
  },
  {
    slug: 'gym-tubuh-atas',
    name: 'Gym / Latihan Beban (Tubuh Atas & Core)',
    category: ExerciseCategory.STRENGTH,
    metValue: 5.0,
    impactLevel: ImpactLevel.LOW,
    contraindications: ['SHOULDER_PAIN'],
    description: 'Fokus penguatan otot tubuh atas & core untuk menjaga massa otot saat defisit.',
  },
  {
    slug: 'yoga-pilates',
    name: 'Yoga / Pilates',
    category: ExerciseCategory.MOBILITY,
    metValue: 3.0,
    impactLevel: ImpactLevel.LOW,
    contraindications: [],
    description: 'Mobilitas sendi, fleksibilitas, dan pemulihan aktif.',
  },
  {
    slug: 'badminton',
    name: 'Badminton',
    category: ExerciseCategory.CARDIO,
    metValue: 5.5,
    impactLevel: ImpactLevel.MEDIUM,
    contraindications: ['KNEE_PAIN', 'SHOULDER_PAIN'],
    description: 'Kardio dinamis dengan perubahan arah cepat; perhatikan kondisi lutut.',
  },
  {
    slug: 'jogging',
    name: 'Jogging',
    category: ExerciseCategory.CARDIO,
    metValue: 8.3,
    impactLevel: ImpactLevel.HIGH,
    contraindications: ['KNEE_PAIN', 'LOWER_BACK'],
    description: 'Pembakaran kalori tinggi dengan tekanan berulang pada sendi lutut dan punggung.',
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