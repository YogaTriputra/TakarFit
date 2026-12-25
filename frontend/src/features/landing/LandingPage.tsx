import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthModal } from "../../components/AuthModal";
import { useAuthStore } from "../../stores/useAuthStore";

const FEATURES = [
    {
        num: "01",
        tabTitle: "Pre-Entry Assessment",
        tabDesc:
            "Kalkulasi BMR, TDEE, dan target defisit moderat sesuai kondisi sendi tanpa perlu login.",
        eyebrow: "01 • Kalibrasi Metabolik",
        badge: "Mifflin-St Jeor",
        metric: "1.850 – 1.950 kkal",
        desc: "Target defisit harian aman dihitung otomatis dari berat 74 kg, tinggi 170 cm, usia 29 tahun, dan profil sendi ramah lutut.",
        stat1Label: "Estimasi BMR",
        stat1Value: "1.663 kkal/hari",
        stat2Label: "Protein Harian",
        stat2Value: "140 g/hari",
    },
    {
        num: "02",
        tabTitle: "Exercise Picker MET",
        tabDesc:
            "Susun jadwal olahraga mingguan berbasis MET dengan jeda pemulihan otomatis.",
        eyebrow: "02 • Perencana Mingguan",
        badge: "Berbasis MET",
        metric: "1.350 kkal/minggu",
        desc: "Kombinasi Renang, Jalan Cepat, dan Gym Tubuh Atas dengan 3 hari pemulihan agar sendi lutut tetap nyaman.",
        stat1Label: "Frekuensi",
        stat1Value: "4 hari aktif",
        stat2Label: "Keamanan Sendi",
        stat2Value: "Ramah Lutut",
    },
    {
        num: "03",
        tabTitle: "AI Food Scanner",
        tabDesc:
            "Deteksi kalori, makro, dan mikronutrien dari foto makanan lengkap dengan koreksi gramasi.",
        eyebrow: "03 • Scanner Makanan AI",
        badge: "Koreksi Gramasi",
        metric: "540 kkal terdeteksi",
        desc: "Nasi Ayam Bakar & Lalapan diurai otomatis per komponen dengan stepper gramasi real-time dan rincian natrium serta gula.",
        stat1Label: "Protein",
        stat1Value: "42 g Protein",
        stat2Label: "Karbohidrat",
        stat2Value: "48 g Karbohidrat",
    },
    {
        num: "04",
        tabTitle: "Daily Dashboard",
        tabDesc:
            "Pantau sisa kalori, progres protein, agenda latihan, dan tren berat badan 14 hari.",
        eyebrow: "04 • Dashboard Harian",
        badge: "Tren 14 Hari",
        metric: "1.420 kkal tersisa",
        desc: "Satu tampilan tenang untuk melihat sisa kalori, progres makro, agenda olahraga hari ini, dan penurunan berat badan.",
        stat1Label: "Berat Badan",
        stat1Value: "74,0 kg saat ini",
        stat2Label: "Progres",
        stat2Value: "-1,2 kg / 2 minggu",
    },
    {
        num: "05",
        tabTitle: "Coach Takar AI",
        tabDesc:
            "Asisten kontekstual yang memahami riwayat makan, sisa kalori, dan keluhan fisikmu.",
        eyebrow: "05 • Coach Takar Kontekstual",
        badge: "Sinkron Langsung",
        metric: "Sisa 42 g Protein",
        desc: "Minta saran makan malam sesuai sisa kalori atau tukar jadwal latihan ketika lutut terasa pegal dalam satu percakapan.",
        stat1Label: "Saran Menu",
        stat1Value: "Pepes Ikan (460 kkal)",
        stat2Label: "Penyesuaian",
        stat2Value: "Tubuh Atas (30 mnt)",
    },
];

const STEPS = [
    {
        num: "01",
        title: "Isi Profil Tubuh",
        desc: "Masukkan metrik tubuh dan kondisi sendi untuk menghitung target defisit kalori yang realistis.",
    },
    {
        num: "02",
        title: "Susun Jadwal Aman",
        desc: "Pilih aktivitas fisik berbasis MET dengan jeda pemulihan agar tubuh tidak kelelahan.",
    },
    {
        num: "03",
        title: "Catat & Simpan",
        desc: "Scan foto makanan harian dan simpan progresmu ke akun kapan pun kamu siap.",
    },
];

export function LandingPage() {
    const navigate = useNavigate();
    const { initGuestSession, hasCompletedAssessment } = useAuthStore();
    const [activeFeature, setActiveFeature] = useState(0);

    const currentFeature = FEATURES[activeFeature];

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [startingGuest, setStartingGuest] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);

  const handleStartGuest = async () => {
    if (startingGuest) return;
    setGuestError(null);
    setStartingGuest(true);
    try {
      await initGuestSession();
      navigate(hasCompletedAssessment ? "/dashboard" : "/assessment");
    } catch (err) {
      setGuestError(
        err instanceof Error
          ? err.message
          : "Gagal terhubung ke server. Pastikan backend aktif.",
      );
    } finally {
      setStartingGuest(false);
    }
  };

    return (
        <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
            {/* 1. Minimalist Floating Navbar */}
            <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-surface/75">
                <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
                    <a href="#" className="flex items-center gap-2">
                        <span
                            className="w-2 h-2 rounded-full bg-primary"
                            aria-hidden="true"
                        />
                        <span className="font-headline text-lg font-semibold tracking-tight text-on-surface">
                            TakarFit
                        </span>
                    </a>

                    <nav
                        aria-label="Navigasi Utama"
                        className="hidden md:flex items-center gap-10"
                    >
                        <a
                            href="#fitur"
                            className="text-sm text-on-surface-muted hover:text-on-surface transition-colors"
                        >
                            Fitur
                        </a>
                        <a
                            href="#cara-kerja"
                            className="text-sm text-on-surface-muted hover:text-on-surface transition-colors"
                        >
                            Cara Kerja
                        </a>
                        <a
                            href="#prinsip"
                            className="text-sm text-on-surface-muted hover:text-on-surface transition-colors"
                        >
                            Prinsip
                        </a>
                    </nav>

                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => setAuthModalOpen(true)}
                            className="text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
                        >
                            Masuk
                        </button>
                        <button
                            type="button"
                            disabled={startingGuest}
                            onClick={handleStartGuest}
                            className="inline-flex items-center justify-center px-4 py-2 rounded-full bg-primary-soft text-on-primary text-xs font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer"
                        >
                            {startingGuest ? "Menyiapkan..." : "Mulai Gratis"}
                        </button>
                    </div>
                </div>
            </header>

            <main className="flex-1">
                {/* 2. Editorial Hero Section */}
                <section className="hero-aurora w-full pt-12 pb-14 lg:pt-16 lg:pb-20">
                    <div className="max-w-4xl mx-auto px-6 flex flex-col items-center text-center gap-4">
                        <span className="text-xs font-semibold text-primary-soft tracking-wide">
                            Realistis • Berbasis Sains • Anti-Gimmick
                        </span>

                        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-on-surface text-balance max-w-3xl leading-tight">
                            Turun Berat Badan Realistis, Bukan Diet Asal-Asalan.
                        </h1>

                        <p className="text-base text-on-surface-muted text-pretty max-w-xl leading-relaxed">
                            Hitung defisit kalori aman, susun jadwal olahraga sesuai kondisi
                            tubuhmu, dan scan nutrisi makanan lewat foto—langsung coba tanpa
                            perlu daftar dulu.
                        </p>

                        <div className="flex flex-wrap items-center justify-center gap-6 pt-3">
                            <button
                                type="button"
                                disabled={startingGuest}
                                onClick={handleStartGuest}
                                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer"
                            >
                                {startingGuest ? "Menyiapkan Sesi..." : "Mulai Assessment Gratis"}
                            </button>
                            <button
                                type="button"
                                disabled={startingGuest}
                                onClick={handleStartGuest}
                                className="inline-flex items-center gap-1 text-sm font-semibold text-primary-soft hover:text-primary disabled:opacity-60 transition-colors cursor-pointer"
                            >
                                Coba tanpa login →
                            </button>
                        </div>

                        {guestError && (
                            <p className="text-xs text-error bg-error-container/40 border border-error/40 px-4 py-2 rounded-lg">
                                {guestError}
                            </p>
                        )}

                        {/* Borderless Floating UI Preview */}
                        <div className="w-full max-w-3xl mt-8 pt-4 fade-bottom-mask">
                            <div className="px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-6 text-left">
                                {/* Glowing Sky-Blue Calorie Ring */}
                                <div className="flex items-center gap-4">
                                    <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                                        <svg
                                            className="w-32 h-32 -rotate-90"
                                            viewBox="0 0 128 128"
                                            aria-hidden="true"
                                        >
                                            <circle
                                                cx="64"
                                                cy="64"
                                                r="52"
                                                fill="none"
                                                stroke="#1E293B"
                                                strokeWidth="8"
                                            />
                                            <circle
                                                cx="64"
                                                cy="64"
                                                r="52"
                                                fill="none"
                                                stroke="#38BDF8"
                                                strokeWidth="8"
                                                strokeLinecap="round"
                                                strokeDasharray="326.7"
                                                strokeDashoffset="88"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                            <span className="font-headline text-xl font-semibold text-on-surface tabular-nums">
                                                1.420
                                            </span>
                                            <span className="text-[11px] font-semibold text-primary-soft">
                                                kkal sisa
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <span className="text-[15px] font-semibold text-on-surface">
                                            Keseimbangan Kalori
                                        </span>
                                        <span className="text-xs text-on-surface-muted tabular-nums">
                                            Target 1.950 • Masuk 780 • Olahraga +250
                                        </span>
                                        <span className="text-[11px] font-semibold text-primary-soft mt-1">
                                            Jalan Cepat 35 mnt • Ramah Lutut
                                        </span>
                                    </div>
                                </div>

                                <div className="hidden sm:block w-px h-24 bg-outline-subtle/60" />

                                {/* Floating Coach Takar Greeting */}
                                <div className="flex items-center gap-3 max-w-xs">
                                    <div className="w-12 h-12 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center shrink-0 text-primary font-display font-bold">
                                        CT
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <span className="text-xs font-semibold text-primary-soft">
                                            Coach Takar
                                        </span>
                                        <p className="text-xs text-on-surface-muted text-pretty leading-relaxed">
                                            &ldquo;Sisa proteinmu masih 42g. Mau saran makan malam
                                            sesuai sisa kalori?&rdquo;
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 3. Features Section (Borderless Editorial Flow) */}
                <section
                    id="fitur"
                    className="max-w-6xl mx-auto px-6 py-12 lg:py-16 border-t border-outline-subtle/50"
                >
                    <div className="mb-8 max-w-xl">
                        <span className="text-[11px] font-semibold text-primary-soft uppercase tracking-wider">
                            Ekosistem Terpadu
                        </span>
                        <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                            Dirancang untuk progres yang bertahan lama.
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                        {/* Left: Interactive Text Tabs */}
                        <div className="lg:col-span-5 flex flex-col divide-y divide-outline-subtle/50">
                            {FEATURES.map((feature, idx) => {
                                const isActive = idx === activeFeature;
                                return (
                                    <button
                                        key={feature.num}
                                        type="button"
                                        onClick={() => setActiveFeature(idx)}
                                        className={`text-left py-4 pl-4 border-l-2 flex flex-col gap-1 transition-colors cursor-pointer ${isActive
                                                ? "border-primary"
                                                : "border-transparent hover:border-outline"
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={`font-mono text-xs tabular-nums ${isActive ? "text-primary" : "text-primary-soft"
                                                    }`}
                                            >
                                                {feature.num}
                                            </span>
                                            <span
                                                className={`font-headline text-lg font-semibold ${isActive ? "text-on-surface" : "text-on-surface-muted"
                                                    }`}
                                            >
                                                {feature.tabTitle}
                                            </span>
                                        </div>
                                        <p className="text-sm text-on-surface-muted pl-8 leading-relaxed">
                                            {feature.tabDesc}
                                        </p>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Right: Borderless Floating Visual Preview */}
                        <div className="lg:col-span-7 feature-aurora py-8 px-6 flex flex-col items-center justify-center">
                            <div className="w-full max-w-lg flex flex-col gap-6">
                                <div className="flex items-center justify-between border-b border-outline-subtle/60 pb-3">
                                    <span className="text-xs font-semibold text-primary-soft">
                                        {currentFeature.eyebrow}
                                    </span>
                                    <span className="font-mono text-xs text-on-surface-muted tabular-nums">
                                        {currentFeature.badge}
                                    </span>
                                </div>

                                <div className="flex flex-col gap-3">
                                    <span className="font-display text-3xl sm:text-4xl font-bold text-primary tabular-nums">
                                        {currentFeature.metric}
                                    </span>
                                    <p className="text-[15px] text-on-surface-muted text-pretty leading-relaxed">
                                        {currentFeature.desc}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-8 pt-3 border-t border-outline-subtle/60">
                                    <div className="flex flex-col">
                                        <span className="text-xs font-semibold text-on-surface-muted">
                                            {currentFeature.stat1Label}
                                        </span>
                                        <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                                            {currentFeature.stat1Value}
                                        </span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs font-semibold text-on-surface-muted">
                                            {currentFeature.stat2Label}
                                        </span>
                                        <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                                            {currentFeature.stat2Value}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. "Cara Kerja" Section */}
                <section
                    id="cara-kerja"
                    className="max-w-6xl mx-auto px-6 py-12 lg:py-16 border-t border-outline-subtle/50"
                >
                    <div className="mb-10 max-w-xl">
                        <span className="text-[11px] font-semibold text-primary-soft uppercase tracking-wider">
                            Alur Sederhana
                        </span>
                        <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface mt-1">
                            Mulai dalam tiga langkah tenang.
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
                        {STEPS.map((step) => (
                            <div key={step.num} className="flex flex-col gap-3">
                                <span className="font-display text-4xl font-bold text-primary/70 tabular-nums">
                                    {step.num}
                                </span>
                                <h3 className="font-headline text-lg font-semibold text-on-surface">
                                    {step.title}
                                </h3>
                                <p className="text-sm text-on-surface-muted text-pretty leading-relaxed">
                                    {step.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 5. Elegant Bottom CTA */}
                <section
                    id="prinsip"
                    className="cta-aurora w-full py-14 lg:py-20 border-t border-outline-subtle/50"
                >
                    <div className="max-w-3xl mx-auto px-6 text-center flex flex-col items-center gap-6">
                        <h2 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                            Mulai perjalananmu tanpa ribet.
                        </h2>
                        <button
                            type="button"
                            onClick={handleStartGuest}
                            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary transition-colors cursor-pointer"
                        >
                            Coba Gratis Sekarang
                        </button>
                    </div>
                </section>
            </main>

            {/* Ultra-Minimal Footer */}
            <footer className="border-t border-outline-subtle/50">
                <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-on-surface-muted">
                        © 2026 TakarFit • Pelacakan kalori &amp; latihan berbasis sains.
                    </span>
                    <div className="flex items-center gap-6">
                        <a
                            href="#fitur"
                            className="text-xs text-on-surface-muted hover:text-on-surface"
                        >
                            Fitur
                        </a>
                        <a
                            href="#cara-kerja"
                            className="text-xs text-on-surface-muted hover:text-on-surface"
                        >
                            Cara Kerja
                        </a>
                        <button
                            type="button"
                            onClick={handleStartGuest}
                            className="text-xs text-primary-soft hover:text-primary cursor-pointer"
                        >
                            Mulai Gratis
                        </button>
                    </div>
                </div>
            </footer>

            <AuthModal
                open={authModalOpen}
                initialMode="login"
                onClose={() => setAuthModalOpen(false)}
            />
        </div>
    );
}
