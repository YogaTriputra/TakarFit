import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  LogOut,
  Save,
  ShieldCheck,
  User,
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
} from "../assesment/utils/metabolicCalculator";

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

export function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();
  const { profile, setProfile } = useProfileStore();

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

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    setSavedBanner(false);
    setLimitations((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setErrorMsg(null);
    setSavedBanner(false);
    setSaving(true);

    try {
      const updated = await apiFetch<BodyProfile>("/profile/assessment", {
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
      setProfile(updated);
      setSavedBanner(true);
      void queryClient.invalidateQueries({ queryKey: ["tracker", "daily"] });
      void queryClient.invalidateQueries({ queryKey: ["workouts"] });
      void queryClient.invalidateQueries({ queryKey: ["coach", "context"] });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memperbarui profil tubuh.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <header>
        <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
          Profil Tubuh &amp; Akun
        </h1>
        <p className="text-sm text-on-surface-muted mt-1">
          Perbarui metrik tubuh, batasan sendi, atau amankan progres ke akun
          permanen
        </p>
      </header>

      {/* Account Status Card */}
      <section className="p-5 rounded-2xl bg-surface-card border border-outline-subtle flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center text-primary">
            <User className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-on-surface">
                {user?.isGuest ? "Mode Tamu Aktif" : (user?.name ?? "Pengguna")}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                  user?.isGuest
                    ? "bg-warning-container/60 text-warning"
                    : "bg-success-container/60 text-success"
                }`}
              >
                {user?.isGuest ? "Belum Terdaftar" : "Akun Permanen"}
              </span>
            </div>
            <p className="text-xs text-on-surface-muted mt-0.5">
              {user?.isGuest
                ? "Daftarkan email & password agar progresmu aman lintas perangkat."
                : user?.email}
            </p>
          </div>
        </div>

        {user?.isGuest ? (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2 rounded-full bg-primary-soft text-on-primary text-xs font-semibold hover:bg-primary transition-colors cursor-pointer"
          >
            Simpan Progres ke Akun
          </button>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-outline hover:border-error text-xs font-semibold text-on-surface-muted hover:text-error transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        )}
      </section>

      {/* Body Profile Form */}
      <form
        onSubmit={handleSave}
        className="p-6 rounded-2xl bg-surface-card border border-outline-subtle flex flex-col gap-6"
      >
        {/* Metabolic Summary Preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-outline-subtle/60">
          <div>
            <span className="text-[11px] text-on-surface-muted block">BMR</span>
            <span className="font-headline text-lg font-bold text-on-surface tabular-nums">
              {plan.bmr.toLocaleString("id-ID")} kkal
            </span>
          </div>
          <div>
            <span className="text-[11px] text-on-surface-muted block">TDEE</span>
            <span className="font-headline text-lg font-bold text-on-surface tabular-nums">
              {plan.tdee.toLocaleString("id-ID")} kkal
            </span>
          </div>
          <div>
            <span className="text-[11px] text-on-surface-muted block">
              Target Kalori Aman
            </span>
            <span className="font-headline text-lg font-bold text-primary tabular-nums">
              {plan.dailyCalorieTarget.toLocaleString("id-ID")} kkal
            </span>
          </div>
          <div>
            <span className="text-[11px] text-on-surface-muted block">
              Target Makro (P/K/L)
            </span>
            <span className="font-mono text-xs font-semibold text-primary-soft tabular-nums">
              {plan.proteinTargetG}g / {plan.carbsTargetG}g / {plan.fatTargetG}g
            </span>
          </div>
        </div>

        {plan.safetyWarning && (
          <div className="p-3.5 rounded-xl bg-warning-container/30 border border-warning/40 flex items-start gap-2.5 text-xs text-on-warning-container">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <span>{plan.safetyWarning}</span>
          </div>
        )}

        {savedBanner && (
          <div className="p-3.5 rounded-xl bg-success-container/40 border border-success/40 flex items-center gap-2 text-xs text-success">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Profil tubuh dan target metabolik berhasil diperbarui ke server!
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-error-container/50 border border-error/40 text-xs text-error">
            {errorMsg}
          </div>
        )}

        {/* Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Berat Badan (kg)
            </span>
            <input
              type="number"
              step="0.1"
              min={35}
              max={250}
              value={weightKg}
              onChange={(e) => {
                setSavedBanner(false);
                setWeightKg(Number(e.target.value));
              }}
              className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Tinggi Badan (cm)
            </span>
            <input
              type="number"
              min={120}
              max={230}
              value={heightCm}
              onChange={(e) => {
                setSavedBanner(false);
                setHeightCm(Number(e.target.value));
              }}
              className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Usia (tahun)
            </span>
            <input
              type="number"
              min={15}
              max={90}
              value={age}
              onChange={(e) => {
                setSavedBanner(false);
                setAge(Number(e.target.value));
              }}
              className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Target BB (kg)
            </span>
            <input
              type="number"
              step="0.1"
              min={35}
              max={220}
              value={targetWeightKg}
              onChange={(e) => {
                setSavedBanner(false);
                setTargetWeightKg(Number(e.target.value));
              }}
              className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2 text-sm text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        {/* Gender */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface">
            Jenis Kelamin Biologis
          </span>
          <div className="flex flex-wrap gap-3">
            {(
              [
                { value: "MALE", label: "Laki-laki" },
                { value: "FEMALE", label: "Perempuan" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSavedBanner(false);
                  setGender(opt.value);
                }}
                className={`px-5 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                  gender === opt.value
                    ? "border-primary bg-primary-container/60 text-on-primary-container"
                    : "border-outline-subtle text-on-surface-muted hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Activity Level */}
        <div className="flex flex-col gap-2">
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
                  onClick={() => {
                    setSavedBanner(false);
                    setActivityLevel(opt.value);
                  }}
                  className={`text-left pl-4 py-3 pr-3 border-l-2 flex flex-col gap-1 transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary-container/20"
                      : "border-outline-subtle hover:border-outline"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface">
                      {opt.label}
                    </span>
                    {active && <CheckCircle2 className="w-4 h-4 text-primary" />}
                  </div>
                  <span className="text-[11px] text-on-surface-muted">
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Physical Limitations */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface">
            Batasan Fisik &amp; Kondisi Sendi
          </span>
          <div className="flex flex-wrap gap-2">
            {LIMITATION_OPTIONS.map((item) => {
              const active = limitations.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => toggleLimitation(item.value)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary-container/60 text-on-primary-container"
                      : "border-outline-subtle text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setSavedBanner(false);
                setLimitations([]);
              }}
              className={`px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                limitations.length === 0
                  ? "border-primary bg-primary-container/60 text-on-primary-container"
                  : "border-outline-subtle text-on-surface-muted hover:text-on-surface"
              }`}
            >
              Tidak Ada
            </button>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
          </button>
        </div>
      </form>

      <AuthModal
        open={authModalOpen}
        initialMode="claim"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
