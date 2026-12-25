import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowRight,
    Check,
    CheckCircle2,
    User,
    AlertTriangle,
} from "lucide-react";
import { AuthModal } from "../../components/AuthModal";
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

const LIMITATION_OPTIONS: Array<{ value: PhysicalLimitation; label: string }> =
    [
        { value: "KNEE_PAIN", label: "Nyeri Lutut" },
        { value: "LOWER_BACK", label: "Punggung Bawah" },
        { value: "SHOULDER_PAIN", label: "Cedera Bahu" },
    ];

export function AssessmentPage() {
    const navigate = useNavigate();
    const { user, initGuestSession, markAssessmentDone } = useAuthStore();
    const setProfile = useProfileStore((s) => s.setProfile);

    const [weightKg, setWeightKg] = useState(74);
    const [heightCm, setHeightCm] = useState(170);
    const [age, setAge] = useState(29);
    const [targetWeightKg, setTargetWeightKg] = useState(67);
    const [gender, setGender] = useState<Gender>("MALE");
    const [activityLevel, setActivityLevel] = useState<ActivityLevel>("LIGHT");
    const [limitations, setLimitations] = useState<PhysicalLimitation[]>([
        "KNEE_PAIN",
    ]);
    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const plan = useMemo(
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

    const toggleLimitation = (item: PhysicalLimitation) => {
        setLimitations((prev) =>
            prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;
        setSubmitError(null);
        setIsSubmitting(true);
        try {
            await initGuestSession();
            const savedProfile = await apiFetch<BodyProfile>(
                "/profile/assessment",
                {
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
                },
            );
            setProfile(savedProfile);
            markAssessmentDone();
            navigate("/dashboard");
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
                <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Link to="/" className="flex items-center gap-2">
                            <span
                                className="w-2 h-2 rounded-full bg-primary"
                                aria-hidden="true"
                            />
                            <span className="font-headline text-lg font-semibold tracking-tight">
                                TakarFit
                            </span>
                        </Link>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-soft">
                            <span className="text-on-surface-muted">•</span>
                            {user?.isGuest === false ? "Akun Terdaftar" : "Mode Tamu"}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => setAuthModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-outline hover:border-primary/60 text-xs font-semibold text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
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
                <div className="max-w-3xl mx-auto px-6 py-10 flex flex-col gap-6">
                    {/* Progress & Title */}
                    <header className="flex flex-col gap-3">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-primary-soft">
                                Pre-Entry Assessment • Kalibrasi Awal
                            </span>
                            <span className="font-mono text-on-surface-muted">
                                Wajib sebelum masuk Dashboard
                            </span>
                        </div>

                        <div className="w-full h-1 rounded-full bg-surface-elevated overflow-hidden">
                            <div className="h-full w-full rounded-full bg-primary" />
                        </div>

                        <div className="pt-1 flex flex-col gap-1">
                            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                                Profil Tubuh &amp; Target Realistis
                            </h1>
                            <p className="text-sm text-on-surface-muted max-w-2xl leading-relaxed">
                                Data tubuh digunakan untuk menghitung BMR (Mifflin-St Jeor) dan
                                defisit kalori aman agar massa otot serta sendi tetap terjaga.
                            </p>
                        </div>
                    </header>

                    {/* Coach Takar Guided Bubble */}
                    <div
                        className={`flex items-start gap-3.5 p-4 rounded-xl border ${plan.safetyWarning
                                ? "bg-warning-container/30 border-warning/40"
                                : "bg-surface-card/70 border-outline-subtle"
                            }`}
                    >
                        <div className="w-10 h-10 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center shrink-0 text-primary font-display text-sm font-bold">
                            CT
                        </div>
                        <div className="flex flex-col gap-1 text-xs leading-relaxed">
                            <span className="font-semibold text-primary-soft flex items-center gap-1.5">
                                {plan.safetyWarning && (
                                    <AlertTriangle className="w-3.5 h-3.5 text-warning" />
                                )}
                                Coach Takar
                            </span>
                            <p className="text-on-surface-muted">
                                {plan.safetyWarning
                                    ? plan.safetyWarning
                                    : limitations.length > 0
                                        ? "Oke, batasan sendimu sudah saya catat. Nanti di Perencana Olahraga, gerakan berisiko tinggi akan otomatis saya beri tanda peringatan."
                                        : "Isi data tubuhmu dengan jujur ya—target defisit di bawah akan menyesuaikan secara real-time."}
                            </p>
                        </div>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                        {/* Row 1: Body Metrics */}
                        <section className="pt-6 border-t border-outline-subtle/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <label className="flex flex-col gap-1.5">
                                <span className="text-xs font-semibold text-on-surface-muted">
                                    Berat Badan (kg)
                                </span>
                                <input
                                    type="number"
                                    value={weightKg}
                                    min={35}
                                    max={220}
                                    onChange={(e) => setWeightKg(Number(e.target.value))}
                                    className="w-full rounded-md bg-surface-card border border-outline-subtle text-on-surface px-3 py-2 text-sm tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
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
                                    className="w-full rounded-md bg-surface-card border border-outline-subtle text-on-surface px-3 py-2 text-sm tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                />
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="text-xs font-semibold text-on-surface-muted">
                                    Usia (tahun)
                                </span>
                                <input
                                    type="number"
                                    value={age}
                                    min={15}
                                    max={90}
                                    onChange={(e) => setAge(Number(e.target.value))}
                                    className="w-full rounded-md bg-surface-card border border-outline-subtle text-on-surface px-3 py-2 text-sm tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                />
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="text-xs font-semibold text-on-surface-muted">
                                    Target BB (kg)
                                </span>
                                <input
                                    type="number"
                                    value={targetWeightKg}
                                    min={35}
                                    max={200}
                                    onChange={(e) => setTargetWeightKg(Number(e.target.value))}
                                    className="w-full rounded-md bg-surface-card border border-outline-subtle text-on-surface px-3 py-2 text-sm tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                />
                            </label>
                        </section>

                        {/* Row 2: Gender */}
                        <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-2.5">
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
                                            className={`px-5 py-2 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${active
                                                    ? "border-primary bg-primary-container/60 text-on-primary-container"
                                                    : "border-outline-subtle text-on-surface-muted hover:text-on-surface hover:border-outline"
                                                }`}
                                        >
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* Row 3: Activity Level */}
                        <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-2.5">
                            <span className="text-xs font-semibold text-on-surface">
                                Tingkat Aktivitas Harian
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {ACTIVITY_OPTIONS.map((opt) => {
                                    const active = activityLevel === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setActivityLevel(opt.value)}
                                            className={`text-left pl-4 py-3 pr-3 border-l-2 flex flex-col gap-1 transition-colors cursor-pointer ${active
                                                    ? "border-primary bg-primary-container/20"
                                                    : "border-outline-subtle hover:border-outline"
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
                                                className={`text-xs ${active ? "text-primary-soft" : "text-on-surface-muted"
                                                    }`}
                                            >
                                                {opt.desc}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        {/* Row 4: Physical Limitations */}
                        <section className="pt-6 border-t border-outline-subtle/50 flex flex-col gap-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-on-surface">
                                    Batasan Fisik &amp; Kondisi Sendi (Opsional)
                                </span>
                                <span className="text-xs text-on-surface-muted">
                                    Pilih yang relevan
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {LIMITATION_OPTIONS.map((item) => {
                                    const active = limitations.includes(item.value);
                                    return (
                                        <button
                                            key={item.value}
                                            type="button"
                                            onClick={() => toggleLimitation(item.value)}
                                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${active
                                                    ? "border-primary bg-primary-container/60 text-on-primary-container"
                                                    : "border-outline-subtle text-on-surface-muted hover:text-on-surface hover:border-outline"
                                                }`}
                                        >
                                            {active && <Check className="w-3.5 h-3.5" />}
                                            {item.label}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    onClick={() => setLimitations([])}
                                    className={`px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${limitations.length === 0
                                            ? "border-primary bg-primary-container/60 text-on-primary-container"
                                            : "border-outline-subtle text-on-surface-muted hover:text-on-surface hover:border-outline"
                                        }`}
                                >
                                    Tidak Ada
                                </button>
                            </div>
                        </section>

                        {/* Real-time Preview & Actions */}
                        <section className="pt-6 border-t border-outline-subtle/50 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                            <div className="flex flex-wrap items-center gap-6">
                                <div className="flex flex-col">
                                    <span className="text-[11px] font-semibold text-on-surface-muted">
                                        Estimasi BMR
                                    </span>
                                    <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                                        {plan.bmr.toLocaleString("id-ID")} kkal/hari
                                    </span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[11px] font-semibold text-on-surface-muted">
                                        Target Kalori Aman
                                    </span>
                                    <span className="font-headline text-lg font-semibold text-primary tabular-nums">
                                        {plan.dailyCalorieTarget.toLocaleString("id-ID")} kkal/hari
                                    </span>
                                </div>
                                {plan.estimatedWeeks && (
                                    <div className="flex flex-col">
                                        <span className="text-[11px] font-semibold text-on-surface-muted">
                                            Estimasi Realistis
                                        </span>
                                        <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                                            ~{plan.estimatedWeeks} minggu
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-4">
                                <Link
                                    to="/"
                                    className="px-3 py-2 text-sm font-semibold text-on-surface-muted hover:text-on-surface transition-colors"
                                >
                                    Kembali
                                </Link>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer"
                                >
                                    {isSubmitting ? "Menyimpan..." : "Lanjut ke Dashboard"}
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </section>

                        {submitError && (
                            <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
                                {submitError}
                            </div>
                        )}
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
