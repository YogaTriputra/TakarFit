import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Camera,
  CheckCircle2,
  Dumbbell,
  LayoutDashboard,
  User,
} from "lucide-react";
import { AuthModal } from "../../components/AuthModal";
import { BrandLogo } from "../../components/BrandLogo";
import {
  CoachAvatar,
  type AvatarExpression,
} from "../../components/CoachAvatar";
import { LimitationsPicker } from "../../components/LimitationsPicker";
import { apiFetch } from "../../lib/api";
import { useAuthStore } from "../../stores/useAuthStore";
import { useProfileStore, type BodyProfile } from "../../stores/useProfileStore";
import {
  calculateMetabolicPlan,
  type ActivityLevel,
  type Gender,
  type PhysicalLimitation,
} from "./utils/metabolicCalculator";

const ACTIVITY_OPTIONS: Array<{
  value: ActivityLevel;
  label: string;
  desc: string;
}> = [
  {
    value: "SEDENTARY",
    label: "Sedentari",
    desc: "Kerja meja, minim olahraga terstruktur",
  },
  {
    value: "LIGHT",
    label: "Aktif Ringan",
    desc: "Jalan santai atau latihan 1–3 hari/minggu",
  },
  {
    value: "MODERATE",
    label: "Aktif Sedang",
    desc: "Olahraga rutin 3–5 hari/minggu",
  },
  {
    value: "ACTIVE",
    label: "Sangat Aktif",
    desc: "Latihan intens 6–7 hari/minggu atau kerja fisik",
  },
];

const STEP_META = [
  {
    step: 1,
    tag: "Ukuran Tubuh",
    title: "Berat & Tinggi Badan Saat Ini",
    subtitle:
      "Data antropometri dasar untuk menghitung kebutuhan energi istirahat tubuhmu.",
    coachTip:
      "Berat dan tinggi badan adalah fondasi rumus BMR (Mifflin-St Jeor). Pastikan angka saat ini mendekati kondisi terbarumu ya.",
  },
  {
    step: 2,
    tag: "Usia & Biologis",
    title: "Usia & Jenis Kelamin Biologis",
    subtitle:
      "Komposisi otot dan laju metabolisme dipengaruhi oleh usia serta faktor biologis.",
    coachTip:
      "Rumus metabolik membedakan profil pria dan wanita serta menyesuaikan usia agar target kalorimu tidak terlalu rendah atau berlebihan.",
  },
  {
    step: 3,
    tag: "Aktivitas Harian",
    title: "Tingkat Aktivitas di Luar Olahraga",
    subtitle:
      "Seberapa banyak kamu bergerak dalam rutinitas kerja atau kuliah sehari-hari.",
    coachTip:
      "Aktivitas harian menentukan pengali TDEE (total kalori harian). Pilih yang paling mencerminkan hari-hari normalmu.",
  },
  {
    step: 4,
    tag: "Batasan Fisik",
    title: "Batasan Fisik & Kondisi Kesehatan",
    subtitle:
      "Agar jadwal latihan dan saran menu otomatis menghindari hal yang berisiko.",
    coachTip:
      "Keluhan seperti nyeri lutut, asma, atau asam lambung akan langsung saya ingat saat menyusun latihan maupun mengevaluasi makananmu.",
  },
  {
    step: 5,
    tag: "Target Realistis",
    title: "Tentukan Target Berat Badan Aman",
    subtitle:
      "TakarFit menghitung defisit moderat tanpa mengorbankan massa otot.",
    coachTip:
      "Defisit aman 350–500 kkal/hari membantu lemak turun konsisten tanpa bikin lemas atau diet yoyo.",
  },
  {
    step: 6,
    tag: "Hasil & Tur Fitur",
    title: "Rencana Kalori & Pengenalan TakarFit",
    subtitle:
      "Profilmu sudah tersimpan. Ini ringkasan target dan 4 fitur inti yang siap kamu pakai.",
    coachTip:
      "Mantap! Target metabolikmu sudah saya hitung dan simpan. Yuk kenalan singkat dengan 4 fitur utama sebelum mulai.",
  },
] as const;

const FEATURE_TOUR = [
  {
    title: "1. Perencana Olahraga MET",
    desc: "Susun jadwal Senin–Minggu dari 20 olahraga nyata lengkap dengan proteksi sendi & jeda pemulihan otomatis.",
    icon: Dumbbell,
  },
  {
    title: "2. AI Food Photo Scanner",
    desc: "Foto makananmu untuk deteksi kalori, makro, & mikronutrien lalu koreksi gramasi per bahan sebelum dicatat.",
    icon: Camera,
  },
  {
    title: "3. Daily Tracking Dashboard",
    desc: "Pantau sisa kalori, protein, agenda olahraga hari ini, dan tren berat badan 14 hari secara tenang.",
    icon: LayoutDashboard,
  },
  {
    title: "4. Context-Aware Coach Takar",
    desc: "Konsultasi ide menu sesuai sisa kalori atau tukar latihan saat sendi pegal dalam satu obrolan.",
    icon: Bot,
  },
];

export function AssessmentPage() {
  const navigate = useNavigate();
  const { user, initGuestSession, markAssessmentDone } = useAuthStore();
  const { profile, setProfile } = useProfileStore();

  const [step, setStep] = useState(1);
  const [weightKg, setWeightKg] = useState(profile?.weightKg ?? 74);
  const [heightCm, setHeightCm] = useState(profile?.heightCm ?? 170);
  const [age, setAge] = useState(profile?.age ?? 29);
  const [targetWeightKg, setTargetWeightKg] = useState(
    profile?.targetWeightKg ?? 67,
  );
  const [gender, setGender] = useState<Gender>(profile?.gender ?? "MALE");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    profile?.activityLevel ?? "LIGHT",
  );
  const [limitations, setLimitations] = useState<PhysicalLimitation[]>(
    profile?.physicalLimitations ?? [],
  );

  const [savedPlan, setSavedPlan] = useState<BodyProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const livePlan = useMemo(
    () =>
      calculateMetabolicPlan({
        weightKg,
        heightCm,
        age,
        gender,
        activityLevel,
        targetWeightKg,
      }),
    [weightKg, heightCm, age, gender, activityLevel, targetWeightKg],
  );

  const activeMeta = STEP_META[step - 1];
  const progressPct = Math.round((step / 6) * 100);
  const displayPlan = savedPlan ?? livePlan;

  const avatarState: { expression: AvatarExpression; message: string } = (() => {
    if (isSubmitting) {
      return {
        expression: "thinking",
        message:
          "Sebentar ya, sedang menghitung BMR, TDEE, dan target makronutrien amanmu...",
      };
    }
    if (step === 5 && livePlan.safetyWarning) {
      return {
        expression: "caution",
        message: livePlan.safetyWarning,
      };
    }
    if (step === 4 && limitations.length > 0) {
      return {
        expression: "encouraging",
        message:
          "Oke, kondisimu sudah saya catat. Di Perencana Olahraga dan Coach AI nanti, saran akan menyesuaikan batasanmu.",
      };
    }
    if (step === 6) {
      return {
        expression: displayPlan.safetyWarning ? "caution" : "encouraging",
        message:
          displayPlan.safetyWarning ??
          `Target amanmu ${displayPlan.dailyCalorieTarget.toLocaleString("id-ID")} kkal/hari dengan ${displayPlan.proteinTargetG} g protein. Siap mulai perjalananmu!`,
      };
    }
    return {
      expression: "speaking",
      message: activeMeta.coachTip,
    };
  })();

  const handleNext = () => {
    setSubmitError(null);
    if (step === 1) {
      if (weightKg < 35 || weightKg > 250 || heightCm < 120 || heightCm > 230) {
        setSubmitError(
          "Pastikan berat badan (35–250 kg) dan tinggi badan (120–230 cm) valid.",
        );
        return;
      }
    }
    if (step === 2 && (age < 15 || age > 90)) {
      setSubmitError("Usia harus berada di rentang 15–90 tahun.");
      return;
    }
    setStep((s) => Math.min(6, s + 1));
  };

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 5) {
      handleNext();
      return;
    }
    if (step === 6) {
      navigate("/dashboard");
      return;
    }
    if (isSubmitting) return;

    if (targetWeightKg < 35 || targetWeightKg > 220) {
      setSubmitError("Target berat badan harus di rentang 35–220 kg.");
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await initGuestSession();
      const savedProfile = await apiFetch<BodyProfile>("/profile/assessment", {
        method: "PUT",
        body: JSON.stringify({
          weightKg,
          heightCm,
          age,
          gender,
          activityLevel,
          physicalLimitations: limitations,
          targetWeightKg,
        }),
      });
      setProfile(savedProfile);
      setSavedPlan(savedProfile);
      markAssessmentDone();
      setStep(6);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan assessment ke server.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body antialiased">
      {/* Top Bar */}
      <header className="w-full backdrop-blur-md sticky top-0 z-30 border-b border-outline-subtle/50 bg-surface/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center">
              <BrandLogo />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-soft">
              <span className="text-on-surface-muted">•</span>
              {user?.isGuest === false ? "Akun Terdaftar" : "Mode Tamu"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full border border-outline hover:border-primary/60 text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5" />
            {user?.isGuest === false
              ? (user.name ?? user.email ?? "Akun Terdaftar")
              : "Masuk / Simpan Akun"}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full bg-[radial-gradient(ellipse_65%_40%_at_50%_0%,rgba(56,189,248,0.10),transparent_70%)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-6">
          {/* Progress & Step Title */}
          <header className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-semibold text-primary-soft">
                Langkah {step} dari 6 • {activeMeta.tag}
              </span>
              <span className="font-mono text-on-surface-muted tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-surface-elevated overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="pt-1 flex flex-col gap-1">
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                {activeMeta.title}
              </h1>
              <p className="text-sm text-on-surface-muted max-w-2xl leading-relaxed">
                {activeMeta.subtitle}
              </p>
            </div>
          </header>

          {/* Interactive AI Avatar */}
          <CoachAvatar
            expression={avatarState.expression}
            message={avatarState.message}
          />

          {/* Step Content */}
          <form onSubmit={handleSaveAssessment} className="flex flex-col gap-6">
            {step === 1 && (
              <section className="pt-6 border-t border-outline-subtle/50 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface-muted">
                    Berat Badan Saat Ini (kg)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={weightKg}
                    min={35}
                    max={250}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full rounded-lg bg-surface-card border border-outline-subtle text-on-surface px-4 py-3 text-base font-mono tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface-muted">
                    Tinggi Badan (cm)
                  </span>
                  <input
                    type="number"
                    value={heightCm}
                    min={120}
                    max={230}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full rounded-lg bg-surface-card border border-outline-subtle text-on-surface px-4 py-3 text-base font-mono tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </section>
            )}

            {step === 2 && (
              <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-6">
                <label className="flex flex-col gap-1.5 max-w-xs">
                  <span className="text-xs font-semibold text-on-surface-muted">
                    Usia (tahun)
                  </span>
                  <input
                    type="number"
                    value={age}
                    min={15}
                    max={90}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full rounded-lg bg-surface-card border border-outline-subtle text-on-surface px-4 py-3 text-base font-mono tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <div className="flex flex-col gap-2.5">
                  <span className="text-xs font-semibold text-on-surface">
                    Jenis Kelamin Biologis
                  </span>
                  <div className="flex flex-wrap gap-3">
                    {(
                      [
                        { value: "MALE", label: "Laki-laki" },
                        { value: "FEMALE", label: "Perempuan" },
                      ] as const
                    ).map((opt) => {
                      const active = gender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setGender(opt.value)}
                          className={`px-5 py-2.5 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${
                            active
                              ? "border-primary bg-primary-container/60 text-on-primary-container"
                              : "border-outline-subtle text-on-surface-muted hover:text-on-surface hover:border-outline"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-3">
                <span className="text-xs font-semibold text-on-surface">
                  Pilih Tingkat Aktivitas Harian
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ACTIVITY_OPTIONS.map((opt) => {
                    const active = activityLevel === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setActivityLevel(opt.value)}
                        className={`text-left pl-4 py-3.5 pr-3 border-l-2 rounded-r-xl flex flex-col gap-1 transition-colors cursor-pointer ${
                          active
                            ? "border-primary bg-primary-container/20"
                            : "border-outline-subtle bg-surface-card/40 hover:border-outline"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-on-surface">
                            {opt.label}
                          </span>
                          {active && (
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                          )}
                        </div>
                        <span
                          className={`text-xs ${
                            active
                              ? "text-primary-soft"
                              : "text-on-surface-muted"
                          }`}
                        >
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {step === 4 && (
              <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-on-surface">
                    Pilih atau Tambah Kondisi Tubuhmu (Opsional)
                  </span>
                  <span className="text-xs text-on-surface-muted">
                    Boleh lebih dari satu
                  </span>
                </div>
                <LimitationsPicker
                  value={limitations}
                  onChange={setLimitations}
                />
              </section>
            )}

            {step === 5 && (
              <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-6">
                <label className="flex flex-col gap-1.5 max-w-xs">
                  <span className="text-xs font-semibold text-on-surface-muted">
                    Target Berat Badan (kg)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={targetWeightKg}
                    min={35}
                    max={220}
                    onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                    className="w-full rounded-lg bg-surface-card border border-outline-subtle text-on-surface px-4 py-3 text-base font-mono tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <div className="p-4 sm:p-5 rounded-2xl bg-surface-card border border-outline-subtle grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-muted block">
                      Estimasi BMR
                    </span>
                    <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                      {livePlan.bmr.toLocaleString("id-ID")} kkal
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-muted block">
                      TDEE Harian
                    </span>
                    <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                      {livePlan.tdee.toLocaleString("id-ID")} kkal
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-muted block">
                      Target Kalori Aman
                    </span>
                    <span className="font-headline text-lg font-semibold text-primary tabular-nums">
                      {livePlan.dailyCalorieTarget.toLocaleString("id-ID")} kkal
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-on-surface-muted block">
                      Estimasi Realistis
                    </span>
                    <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                      {livePlan.estimatedWeeks
                        ? `~${livePlan.estimatedWeeks} minggu`
                        : "Maintenance"}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {step === 6 && (
              <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-6">
                {/* Result Breakdown */}
                <div className="p-5 rounded-2xl bg-surface-card border border-outline-subtle flex flex-col gap-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <span className="text-[11px] text-on-surface-muted block">
                        BMR
                      </span>
                      <span className="font-headline text-lg font-bold text-on-surface tabular-nums">
                        {displayPlan.bmr.toLocaleString("id-ID")} kkal
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-on-surface-muted block">
                        TDEE
                      </span>
                      <span className="font-headline text-lg font-bold text-on-surface tabular-nums">
                        {displayPlan.tdee.toLocaleString("id-ID")} kkal
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-on-surface-muted block">
                        Target Kalori
                      </span>
                      <span className="font-headline text-lg font-bold text-primary tabular-nums">
                        {displayPlan.dailyCalorieTarget.toLocaleString("id-ID")}{" "}
                        kkal
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-on-surface-muted block">
                        Estimasi Target
                      </span>
                      <span className="font-headline text-lg font-bold text-success tabular-nums">
                        {displayPlan.estimatedWeeks
                          ? `~${displayPlan.estimatedWeeks} minggu`
                          : "Maintenance"}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-outline-subtle/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-on-surface-muted block">
                        Protein
                      </span>
                      <span className="font-mono font-semibold text-primary-soft tabular-nums">
                        {displayPlan.proteinTargetG} g/hari
                      </span>
                    </div>
                    <div>
                      <span className="text-on-surface-muted block">
                        Karbohidrat
                      </span>
                      <span className="font-mono font-semibold text-on-surface tabular-nums">
                        {displayPlan.carbsTargetG} g/hari
                      </span>
                    </div>
                    <div>
                      <span className="text-on-surface-muted block">Lemak</span>
                      <span className="font-mono font-semibold text-on-surface tabular-nums">
                        {displayPlan.fatTargetG} g/hari
                      </span>
                    </div>
                    <div>
                      <span className="text-on-surface-muted block">Serat</span>
                      <span className="font-mono font-semibold text-success tabular-nums">
                        {displayPlan.fiberTargetG} g/hari
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4-Feature Interactive Tour */}
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-semibold text-primary-soft uppercase tracking-wider">
                    Tur Fitur Utama TakarFit
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {FEATURE_TOUR.map(({ title, desc, icon: Icon }) => (
                      <div
                        key={title}
                        className="p-4 rounded-xl bg-surface-card/70 border border-outline-subtle flex items-start gap-3"
                      >
                        <div className="w-9 h-9 rounded-lg bg-primary-container/70 text-primary flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-on-surface">
                            {title}
                          </p>
                          <p className="text-[11px] text-on-surface-muted mt-1 leading-relaxed">
                            {desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {submitError && (
              <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
                {submitError}
              </div>
            )}

            {/* Navigation Footer */}
            <section className="pt-4 border-t border-outline-subtle/50 flex flex-wrap items-center justify-between gap-4">
              {step === 1 ? (
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-on-surface-muted hover:text-on-surface transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Beranda
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setSubmitError(null);
                    setStep((s) => Math.max(1, s - 1));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali
                </button>
              )}

              {step < 5 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Lanjut
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : step === 5 ? (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isSubmitting ? "Menghitung..." : "Hitung & Lihat Rencana"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/workouts")}
                    className="px-4 py-2.5 rounded-full border border-outline hover:border-primary text-xs sm:text-sm font-semibold text-on-surface transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Susun Jadwal Olahraga
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Masuk ke Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>
          </form>
        </div>
      </main>

      <AuthModal
        open={authModalOpen}
        initialMode={user?.isGuest === false ? "login" : "claim"}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
