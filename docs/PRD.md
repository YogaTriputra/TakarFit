# Product Requirements Document (PRD) — TakarFit

## 1. Ringkasan Produk

**TakarFit** adalah aplikasi web **tracking kalori dan perencana olahraga realistis untuk menurunkan berat badan** yang dirancang secara ilmiah, aman, dan anti-gimmick. Aplikasi ini membantu pengguna memahami kebutuhan energi tubuhnya, menyusun jadwal olahraga yang sesuai kondisi fisik, mencatat asupan nutrisi harian dengan mudah lewat foto makanan, serta mendapatkan pendampingan dari **Interactive AI Avatar**.

### Prinsip Utama Produk
1. **Realistis & Aman secara Fisiologis:** Tidak menjanjikan penurunan berat badan instan. Defisit kalori dan jadwal olahraga dihitung berdasarkan data antropometri, tingkat aktivitas, dan batas pemulihan tubuh.
2. **Ramah Pemula & Minim Hambatan (Guest-First):** Pengguna dapat langsung mencoba fitur inti melalui *Guest Mode* sebelum diminta membuat akun untuk menyimpan progres secara permanen.
3. **Dipandu secara Interaktif:** *Interactive AI Avatar* hadir sejak detik pertama untuk memandu pengisian data tubuh, menjelaskan alasan di balik setiap angka, dan mengenalkan fitur aplikasi.

---

## 2. Target Pengguna & Alur Akses (Guest Mode -> Claim Account)

### Strategi Autentikasi (Opsi A — Backend Guest Session)
1. **Guest Mode (Otomatis saat pertama kali mencoba):**
   - Ketika pengguna membuka TakarFit dan memulai *Pre-Entry Assessment*, backend membuat entitas `User` sementara (`isGuest: true`, `email: null`, `passwordHash: null`) dan memberikan token sesi (JWT) yang disimpan di browser.
   - Seluruh fitur (Assessment, Exercise Picker, Dashboard, simulasi Food Log, dan AI Avatar) berjalan menggunakan API dan database yang sama.
2. **Claim Account (Upgrade ke Akun Permanen):**
   - Pengguna melihat ajakan non-intrusif (banner/tombol) **"Simpan Progresmu"** serta prompt wajib saat ingin menyimpan data jangka panjang lintas sesi/perangkat.
   - Pengguna cukup mengisi `email` dan `password` (atau metode login yang tersedia) -> backend memperbarui record `User` tersebut (`isGuest: false`), sehingga seluruh profil, jadwal, dan log yang sudah dibuat tetap utuh tanpa migrasi manual.
3. **Login (Pengguna Terdaftar):**
   - Pengguna yang sudah memiliki akun dapat masuk untuk mengakses data mereka dari perangkat mana saja.
4. **Kebijakan Pembersihan Data Guest:**
   - Akun guest yang tidak di-claim dan tidak aktif melewati batas waktu tertentu (misal 14–30 hari) dapat dibersihkan secara berkala.

---

## 3. Interactive AI Avatar & Guided Onboarding

### Konsep & Peran
AI Avatar (misalnya **Coach Takar**) adalah karakter interaktif di UI yang bertindak sebagai pemandu onboarding sekaligus wajah dari AI Coach.

### State Visual & Interaksi Avatar
- **Expression / Animation States:**
  - `idle` — Menunggu input pengguna
  - `speaking` — Menyampaikan panduan, penjelasan, atau ringkasan
  - `thinking` — Memproses kalkulasi BMR/TDEE, analisis foto makanan, atau menyusun saran
  - `encouraging` / `cheering` — Mengapresiasi progres atau target realistis
  - `caution` — Memberi peringatan keamanan (misal target defisit terlalu ekstrem atau olahraga berisiko bagi sendi lutut)
- **Mekanisme Interaksi:** Bubble dialog ringkas + tombol *quick reply* + input form kontekstual di samping/bawah avatar agar pengguna tidak bingung harus mengetik dari nol.

### Alur Perjalanan AI Avatar
1. **Fase 1 — Guided Pre-Entry Assessment:**
   - Avatar menyapa pengguna dan memandu pengisian data satu per satu (atau per kelompok logis):
     1. Berat badan (BB) & tinggi badan (TB)
     2. Usia & jenis kelamin biologis (untuk akurasi rumus BMR)
     3. Aktivitas harian di luar olahraga (sedentari, ringan, sedang, aktif)
     4. Intensitas olahraga saat ini
     5. Keluhan atau batasan fisik (misal nyeri lutut, punggung bawah, asma, atau tidak ada)
     6. Target BB & preferensi laju penurunan berat badan yang sehat
   - Di setiap langkah, avatar menjelaskan **mengapa data tersebut penting** secara singkat (contoh: *"Keluhan lutut penting supaya nanti jadwal lari atau lompat tidak membebani sendimu."*).
2. **Fase 2 — Interpretasi Hasil & Feature Tour:**
   - Setelah kalkulasi selesai, avatar memaparkan hasil **BMR**, **TDEE**, **target kalori harian**, dan **target makro**.
   - Avatar menawarkan tur singkat mengenalkan 4 fitur utama:
     - **Exercise Picker:** Merangkai jadwal olahraga realistis berbasis MET.
     - **AI Food Photo Scanner:** Foto makanan -> estimasi kalori, makro, & mikro otomatis.
     - **Daily Dashboard:** Pantau sisa kalori, makro/mikro, agenda latihan, dan tren BB.
     - **AI Coach:** Tempat tanya substitusi menu atau penyesuaian latihan kapan saja.
3. **Fase 3 — Persistent AI Coach:**
   - Di dalam dashboard, avatar tampil dalam bentuk widget/panel yang bisa dibuka kapan saja dan sudah memahami konteks profil, log makanan hari ini, serta jadwal olahraga pengguna.

---

## 4. Spesifikasi Fitur Inti

### F1: Pre-Entry Assessment & Kalkulator Metabolik Aman
- **Prasyarat:** Wajib diselesaikan sebelum masuk ke Daily Tracking Dashboard.
- **Input:** BB (kg), TB (cm), usia (tahun), jenis kelamin, tingkat aktivitas harian, intensitas olahraga saat ini, daftar keluhan/batasan fisik, target BB (kg).
- **Logika Kalkulasi:**
  - **BMR:** Rumus Mifflin-St Jeor.
  - **TDEE:** `BMR × faktor aktivitas`.
  - **Target Defisit Kalori Aman:** Defisit moderat (umumnya 300–500 kkal/hari di bawah TDEE), dengan batas lantai aman agar tidak jatuh di bawah batas kalori minimum yang sehat (misal tidak lebih rendah dari BMR atau ambang aman 1.200 kkal/hari untuk wanita & 1.500 kkal/hari untuk pria, disesuaikan profil).
  - **Target Makronutrien:** Protein cukup untuk menjaga massa otot saat defisit, ditambah proporsi karbohidrat dan lemak yang seimbang.
- **Output:** Ringkasan profil tubuh, BMR, TDEE, target kalori harian, target gramasi makro (protein, karbo, lemak, serat), dan estimasi waktu realistis mencapai target BB.

### F2: Modular Exercise Picker & Schedule Accumulator
- **Katalog Olahraga Berbasis MET:**
  - Daftar olahraga nyata (Jogging/Lari, Jalan Cepat, Bersepeda, Renang, Gym/Latihan Beban, Yoga/Pilates, Badminton, dll.) dengan nilai **MET** (*Metabolic Equivalent of Task*), tingkat beban sendi (*low/medium/high impact*), dan kategori (*cardio/strength/mobility*).
- **Modular Picker:**
  - Pengguna bebas memilih satu atau mengombinasikan beberapa olahraga, memilih hari pelaksanaan (Senin–Minggu), dan durasi per sesi.
- **Schedule Accumulator & Safety Guardrails:**
  - Menghitung estimasi kalori terbakar per sesi: `MET × BB (kg) × durasi (jam)`.
  - **Aturan Keamanan Kondisi Tubuh:** Jika pengguna memiliki keluhan fisik (misal lutut), sistem memberi peringatan/rekomendasi pengganti untuk olahraga *high-impact* (misal menyarankan Renang, Sepeda Statis, atau Jalan Cepat daripada Lari jarak jauh).
  - **Jeda Pemulihan:** Mendeteksi jadwal latihan intensitas tinggi berturut-turut tanpa hari istirahat dan menyarankan *rest day* atau *active recovery*.

### F3: AI Food Photo Scanner
- **Alur Pengguna:**
  1. Pengguna mengunggah atau mengambil foto makanan (opsional disertai catatan teks singkat seperti *"nasi setengah porsi"*).
  2. Backend memanggil layanan AI Vision untuk mengembalikan **JSON terstruktur** berisi daftar item makanan terdeteksi, estimasi porsi/gramasi, kalori, **makronutrien** (karbohidrat, protein, lemak, serat), dan **mikronutrien utama** (natrium, gula, kalium, kalsium, zat besi, dll.).
  3. **Verifikasi & Koreksi Pengguna:** Pengguna wajib bisa meninjau dan mengubah gramasi/porsi (dengan nilai nutrisi ikut terskala otomatis) sebelum menekan **Simpan ke Log Harian**.

### F4: Daily Tracking Dashboard
- **Komponen Utama:**
  - **Ringkasan Kalori Harian:** Target kalori, kalori masuk (makanan), estimasi kalori keluar (olahraga), dan sisa kalori hari ini.
  - **Progres Makro & Mikro:** Progress bar karbohidrat, protein, lemak, serat, serta indikator mikronutrien kunci (misal natrium & gula agar tetap terkendali).
  - **Agenda Olahraga Hari Ini:** Daftar sesi terjadwal hari ini lengkap dengan status selesai/belum.
  - **Log Berat Badan:** Input BB berkala dan grafik tren untuk melihat progres jangka menengah–panjang.

### F5: Context-Aware AI Chatbot Coach
- **Konteks yang Disuntikkan ke AI:**
  - Profil tubuh & batasan fisik (`BodyProfile`)
  - Target kalori & makro harian
  - Log makanan hari ini (`FoodLog`)
  - Jadwal olahraga minggu ini (`WorkoutSchedule`)
- **Kemampuan Utama:**
  - Saran substitusi menu (misal jika sisa kalori tinggal 350 kkal dan kurang protein).
  - Penyesuaian jadwal latihan jika pengguna kelelahan, melewatkan jadwal, atau mengalami keluhan fisik baru.
  - Edukasi realistis tanpa saran diet ekstrem.

---

## 5. Arsitektur Teknis & Model Data

### Tech Stack
- **Frontend (`frontend/`):** React + Vite + TypeScript, Tailwind CSS, React Router, TanStack Query, Zustand.
- **Backend (`backend/`):** NestJS (TypeScript, CommonJS), `@nestjs/config`, `class-validator`, Prisma ORM, PostgreSQL.

### Entitas Utama Database (`schema.prisma`)
1. `User`: `id`, `email` (nullable untuk guest), `passwordHash` (nullable untuk guest), `isGuest`, `createdAt`, `updatedAt`.
2. `BodyProfile`: `userId`, `weightKg`, `heightCm`, `age`, `gender`, `activityLevel`, `currentExerciseLevel`, `physicalLimitations` (JSON/array), `targetWeightKg`, `bmr`, `tdee`, `dailyCalorieTarget`, `proteinTargetG`, `carbsTargetG`, `fatTargetG`.
3. `ExerciseCatalog`: `id`, `name`, `category`, `metValue`, `impactLevel`, `contraindications` (keluhan yang perlu diwaspadai), `description`.
4. `WorkoutSchedule`: `id`, `userId`, `exerciseId`, `dayOfWeek`, `durationMinutes`, `estimatedCalories`, `isActive`.
5. `WorkoutLog`: `id`, `userId`, `scheduleId` (nullable), `exerciseId`, `loggedDate`, `durationMinutes`, `caloriesBurned`, `completedAt`.
6. `FoodLog`: `id`, `userId`, `loggedAt`, `mealType`, `foodName`, `portionGrams`, `calories`, `carbsG`, `proteinG`, `fatG`, `fiberG`, `micronutrients` (JSON: sodium, sugar, potassium, calcium, iron, dll.), `imageUrl` (opsional), `aiRawResponse` (opsional).
7. `WeightLog`: `id`, `userId`, `weightKg`, `loggedDate`, `note`.
8. `ChatMessage`: `id`, `userId`, `role` (`user` | `assistant`), `content`, `contextSnapshot` (opsional), `createdAt`.

---

## 6. Roadmap Implementasi Bertahap

1. **Fase 0 — Fondasi Proyek:**
   - Instalasi library inti frontend & backend, konfigurasi `.env` & PostgreSQL, serta penyusunan `schema.prisma` + migrasi awal.
2. **Fase 1 — Auth (Guest Mode + Claim + Login) & Guided Pre-Entry Assessment:**
   - Endpoint auth guest, claim account, dan login.
   - Kalkulator BMR/TDEE/defisit aman.
   - UI **Interactive AI Avatar** yang memandu pengisian Pre-Entry Assessment dan menampilkan tur fitur.
3. **Fase 2 — Modular Exercise Picker & Schedule Accumulator:**
   - Seeding `ExerciseCatalog` berbasis MET, aturan validasi kondisi fisik & jeda pemulihan, serta UI penyusun jadwal mingguan.
4. **Fase 3 — Daily Tracking Dashboard & Weight Log:**
   - Ringkasan kalori/makro/mikro harian, checklist olahraga hari ini, dan pencatatan berat badan.
5. **Fase 4 — AI Food Photo Scanner:**
   - Upload foto makanan, integrasi AI Vision ke JSON terstruktur, serta UI koreksi porsi sebelum simpan.
6. **Fase 5 — Context-Aware AI Chatbot Coach:**
   - Integrasi AI Coach ke dalam widget AI Avatar dengan konteks profil, food log, dan jadwal olahraga pengguna.
