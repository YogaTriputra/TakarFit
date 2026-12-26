# TakarFit

Aplikasi web **tracking kalori & perencana olahraga realistis untuk menurunkan berat badan** (anti-gimmick/tidak asal-asalan) dengan pendekatan **Guest-First** — pengguna bisa langsung mencoba fitur inti sebelum membuat akun permanen.

## Fitur Inti

1. **Guest-First Auth & Claim Account**
   Pengguna baru otomatis mendapatkan sesi tamu (`Mode Tamu`) tanpa login di awal, dan kapan saja dapat mengamankan seluruh progres ke akun permanen (email & password) maupun login ulang.
2. **Pre-Entry Assessment (Wajib Sebelum Masuk Dashboard)**
   Input berat badan (BB), tinggi badan (TB), usia, jenis kelamin, aktivitas harian, keluhan/batasan fisik (misalnya nyeri lutut, punggung bawah, cedera bahu), serta target BB. Server menghitung BMR (Mifflin-St Jeor), TDEE, batas lantai kalori aman, makronutrien, dan estimasi waktu realistis.
3. **Modular Exercise Picker & Schedule Accumulator**
   Memilih dan menyusun jadwal mingguan (Senin–Minggu) berbasis MET dari katalog olahraga nyata (`ExerciseCatalog`) lengkap dengan kalkulasi kalori terbakar per sesi, peringatan sendi sesuai keluhan tubuh, dan pengecekan jeda pemulihan (*rest day*).
4. **Daily Tracking Dashboard & Weight Log**
   Menampilkan keseimbangan kalori harian, progres makro & mikronutrien (natrium dan gula), agenda olahraga hari ini (sinkron dengan jadwal mingguan & checklist selesai), pencatatan serta grafik tren berat badan 14 hari, dan daftar log makanan harian dengan *date switcher*.
5. **AI Food Photo Scanner & Korektor Porsi**
   Unggah foto makanan (dengan catatan konteks opsional) untuk dianalisis oleh AI Vision menjadi JSON terstruktur berisi komponen makanan, kalori, makronutrien, dan mikronutrien. Pengguna dapat mengoreksi gramasi tiap bahan secara real-time sebelum menyimpan ke log harian. *(Tersedia mode simulasi otomatis apabila `AI_API_KEY` belum diisi).*
6. **Context-Aware AI Chatbot Coach (Coach Takar)**
   Asisten AI yang membaca profil tubuh, batasan fisik, sisa kalori/protein hari ini, dan jadwal olahraga aktif untuk memberikan rekomendasi substitusi menu (*Pilih Menu Ini*) maupun penyesuaian latihan aman (*Terapkan ke Jadwal*).
7. **Profil Tubuh & Pengaturan Akun**
   Halaman untuk memperbarui metrik tubuh, target BB, kondisi sendi, serta mengelola status akun.

## Tech Stack

- **Frontend (`frontend/`)**: React 19 + Vite + TypeScript
  - Tailwind CSS v4, React Router v7, TanStack Query v5, Zustand, Lucide React
- **Backend (`backend/`)**: NestJS + TypeScript (CommonJS)
  - `@nestjs/config`, `@nestjs/jwt`, `bcryptjs`, `class-validator`, `class-transformer`
  - Prisma ORM + PostgreSQL (Supabase)
  - Gemini Vision & Chat REST API (dengan *fallback* model otomatis & mode simulasi saat `AI_API_KEY` kosong)

## Struktur Proyek

```text
TakarFit/
├── docs/
│   └── PRD.md                  # Product Requirements Document
├── frontend/                   # Client React + Vite + TypeScript
│   ├── .env.example
│   └── src/
│       ├── app/                # Router, AssessmentGuard, AppLayout (desktop + mobile)
│       ├── components/         # Komponen bersama (AuthModal)
│       ├── features/           # landing, assesment, dashboard, workouts, scanner, coach, profile
│       ├── lib/                # Helper fetch API + Bearer JWT
│       └── stores/             # Zustand stores (auth & profile)
├── backend/                    # REST API server NestJS + TypeScript
│   ├── .env.example
│   ├── prisma/                 # schema.prisma, migrations, seed.ts (ExerciseCatalog MET)
│   └── src/
│       ├── auth/               # Guest session, claim account, login, JWT guard
│       ├── profile/            # Assessment & kalkulator metabolik server-side
│       ├── workouts/           # Katalog MET, jadwal mingguan, safety guardrails
│       ├── tracker/            # Dashboard harian, workout log, food log, weight log
│       ├── scanner/            # Analisis foto makanan (AI Vision + koreksi porsi)
│       ├── coach/              # Context-aware AI Coach & workout swap
│       └── prisma/             # Global PrismaService & PrismaModule
└── .gitignore                  # Konfigurasi git terpusat di root monorepo
```

## Menjalankan Proyek (Development)

### 1. Backend (`backend/`)

```bash
cd backend
npm install
```

Buat file `backend/.env` dari template `backend/.env.example`:
- `DATABASE_URL` — Connection string PostgreSQL (disarankan Session Pooler port `5432` jika memakai Supabase)
- `JWT_SECRET` — Kunci rahasia acak untuk JWT
- `FRONTEND_URL` — URL frontend untuk CORS (default `http://localhost:5173`)
- `AI_API_KEY` — API Key Google AI Studio / Gemini *(opsional untuk mode simulasi)*

Jalankan migrasi database, seed katalog olahraga, lalu nyalakan server:

```bash
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

Server berjalan di `http://localhost:3000/api` (cek koneksi DB lewat `GET /api/health`).

Script lain yang tersedia di `backend/`:
- `npm run build` — Build aplikasi NestJS
- `npm run lint` — Menjalankan linter (`oxlint`)
- `npm run test` — Menjalankan unit test (`jest`)

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
```

Buat file `frontend/.env` dari `frontend/.env.example`:
- `VITE_API_URL="http://localhost:3000/api"`

Jalankan server development Vite:

```bash
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`.

Script lain yang tersedia di `frontend/`:
- `npm run build` — Type-check (`tsc -b`) dan build Vite
- `npm run lint` — Menjalankan ESLint
- `npm run preview` — Preview hasil build produksi
