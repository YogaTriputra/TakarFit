# TakarFit

Aplikasi web **tracking kalori & perencana olahraga realistis untuk menurunkan berat badan** (anti-gimmick/tidak asal-asalan).

## Fitur Inti

1. **Pre-Entry Assessment (Wajib Sebelum Masuk Dashboard)**
   Input berat badan (BB), tinggi badan (TB), usia, jenis kelamin, aktivitas harian, intensitas olahraga saat ini, keluhan/batasan fisik (misalnya lutut), serta target BB. Sistem menghitung BMR, TDEE, serta target defisit kalori dan makronutrien yang aman.
2. **Modular Exercise Picker & Schedule Accumulator**
   Memilih jenis olahraga nyata (Jogging/Lari, Gym, Renang, Bersepeda, Jalan Cepat, dll.) atau mengombinasikan beberapa olahraga beserta hari & durasi. Sistem mengakumulasi menjadi jadwal mingguan yang realistis berbasis MET dengan aturan keamanan sesuai kondisi tubuh dan jeda pemulihan.
3. **AI Food Photo Scanner**
   Upload/foto makanan untuk mendapatkan estimasi kalori, makronutrien (karbohidrat, protein, lemak, serat), dan mikronutrien utama (natrium, gula, kalium, kalsium, zat besi, dll.) dalam format JSON terstruktur. User dapat mengoreksi porsi/gramasi sebelum menyimpan ke log harian.
4. **Daily Tracking Dashboard**
   Menampilkan sisa kalori harian, progres makro/mikro, agenda olahraga hari ini, dan log berat badan.
5. **Context-Aware AI Chatbot Coach**
   Chatbot yang memahami profil tubuh, log makanan hari ini, dan jadwal olahraga user untuk memberikan saran substitusi menu maupun penyesuaian jadwal latihan.

## Tech Stack

- **Frontend (`frontend/`)**: React + Vite + TypeScript
  - *Rencana library inti*: Tailwind CSS, React Router, TanStack Query, Zustand
- **Backend (`backend/`)**: NestJS + TypeScript (CommonJS)
  - *Rencana library & database*: `@nestjs/config`, `class-validator`, Prisma ORM + PostgreSQL

## Struktur Proyek

```text
TakarFit/
├── frontend/       # Aplikasi client (React + Vite + TypeScript)
├── backend/        # REST API server (NestJS + TypeScript)
└── .gitignore      # Konfigurasi git terpusat di root monorepo
```

## Menjalankan Proyek (Development)

### Backend (`backend/`)

```bash
cd backend
npm install
npm run start:dev
```

Script lain yang tersedia:
- `npm run build` — Build aplikasi NestJS
- `npm run lint` — Menjalankan linter (`oxlint`)
- `npm run test` — Menjalankan unit test (`jest`)

### Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Script lain yang tersedia:
- `npm run build` — Type-check (`tsc -b`) dan build Vite
- `npm run lint` — Menjalankan ESLint
- `npm run preview` — Preview hasil build produksi
