import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bot,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Trash2,
  Utensils,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useProfileStore } from "../../stores/useProfileStore";

type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";

interface DailyDashboardResponse {
  date: string;
  dayOfWeek: number;
  profile: {
    dailyCalorieTarget: number;
    proteinTargetG: number;
    carbsTargetG: number;
    fatTargetG: number;
    fiberTargetG: number;
    targetWeightKg: number | null;
    currentWeightKg: number | null;
  };
  summary: {
    caloriesIn: number;
    caloriesBurned: number;
    caloriesRemaining: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    sodiumMg: number;
    sugarG: number;
  };
  foods: Array<{
    id: string;
    mealType: MealType;
    foodName: string;
    portionGrams: number;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
  }>;
  workouts: Array<{
    scheduleId: string;
    exerciseId: string;
    name: string;
    metValue: number;
    durationMinutes: number;
    estimatedCalories: number;
    isLowImpact: boolean;
    completed: boolean;
  }>;
  weightLogs: Array<{
    date: string;
    weightKg: number;
  }>;
}

const MEAL_LABELS: Record<MealType, string> = {
  BREAKFAST: "Sarapan",
  LUNCH: "Makan Siang",
  DINNER: "Makan Malam",
  SNACK: "Camilan",
};

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftIsoDate(isoDate: string, offsetDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ProgressRow({
  label,
  current,
  target,
  unit = "g",
}: {
  label: string;
  current: number;
  target: number;
  unit?: string;
}) {
  const pct =
    target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-on-surface">{label}</span>
        <span className="font-mono text-on-surface-muted tabular-nums">
          {Math.round(current)} / {target} {unit}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const queryClient = useQueryClient();
  const profileStore = useProfileStore((s) => s.profile);

  const [selectedDate, setSelectedDate] = useState(getLocalTodayIso);
  const [weightInput, setWeightInput] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const dailyQuery = useQuery({
    queryKey: ["tracker", "daily", selectedDate],
    queryFn: () =>
      apiFetch<DailyDashboardResponse>(`/tracker/daily?date=${selectedDate}`),
  });

  const toggleWorkoutMutation = useMutation({
    mutationFn: (scheduleId: string) =>
      apiFetch("/tracker/workouts/toggle", {
        method: "POST",
        body: JSON.stringify({ scheduleId, date: selectedDate }),
      }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({
        queryKey: ["tracker", "daily", selectedDate],
      });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal memperbarui status latihan.",
      );
    },
  });

  const weightMutation = useMutation({
    mutationFn: (weightKg: number) =>
      apiFetch("/tracker/weight", {
        method: "POST",
        body: JSON.stringify({ weightKg, date: selectedDate }),
      }),
    onSuccess: () => {
      setActionError(null);
      setWeightInput("");
      void queryClient.invalidateQueries({
        queryKey: ["tracker", "daily", selectedDate],
      });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal mencatat berat badan.",
      );
    },
  });

  const deleteFoodMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/tracker/foods/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({
        queryKey: ["tracker", "daily", selectedDate],
      });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal menghapus log makanan.",
      );
    },
  });

  const data = dailyQuery.data;

  const calorieTarget =
    data?.profile.dailyCalorieTarget ?? profileStore?.dailyCalorieTarget ?? 1900;
  const caloriesIn = data?.summary.caloriesIn ?? 0;
  const caloriesBurned = data?.summary.caloriesBurned ?? 0;
  const remainingCalories =
    data?.summary.caloriesRemaining ??
    calorieTarget + caloriesBurned - caloriesIn;

  const ringRatio = Math.min(
    1,
    Math.max(0, caloriesIn / Math.max(1, calorieTarget + caloriesBurned)),
  );
  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference * (1 - ringRatio);

  const weightLogs = useMemo(() => data?.weightLogs ?? [], [data?.weightLogs]);
  const latestWeight =
    weightLogs[weightLogs.length - 1]?.weightKg ??
    data?.profile.currentWeightKg ??
    profileStore?.weightKg ??
    74;
  const targetWeight =
    data?.profile.targetWeightKg ?? profileStore?.targetWeightKg ?? null;

  const chartCoords = useMemo(() => {
    if (weightLogs.length === 0) return [];
    const weights = weightLogs.map((w) => w.weightKg);
    const minW = Math.min(...weights) - 0.5;
    const maxW = Math.max(...weights) + 0.5;
    const span = Math.max(0.5, maxW - minW);

    return weightLogs.map((entry, idx) => {
      const x =
        weightLogs.length === 1
          ? 150
          : (idx / (weightLogs.length - 1)) * 280 + 10;
      const y = 90 - ((entry.weightKg - minW) / span) * 70;
      return { x, y, entry };
    });
  }, [weightLogs]);

  const chartPolyline = chartCoords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const proteinTarget =
    data?.profile.proteinTargetG ?? profileStore?.proteinTargetG ?? 120;
  const remainingProtein = Math.max(
    0,
    proteinTarget - (data?.summary.proteinG ?? 0),
  );

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = weightInput.trim() || String(latestWeight);
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed) || parsed < 30 || parsed > 250) return;
    weightMutation.mutate(Number(parsed.toFixed(1)));
  };

  const workouts = data?.workouts ?? [];
  const foods = data?.foods ?? [];

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Top Header + Date Switcher */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-primary-soft">
            Target defisit terkendali •{" "}
            {profileStore?.physicalLimitations?.length
              ? "Profil Ramah Sendi"
              : "Mode Realistis"}
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface mt-0.5">
            Dashboard Harian
          </h1>
        </div>

        <div className="w-full sm:w-auto flex flex-wrap items-center justify-between sm:justify-end gap-3">
          {/* Date Switcher */}
          <div className="inline-flex items-center gap-1 rounded-full bg-surface-card border border-outline-subtle px-2 py-1.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
              className="p-1 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer"
              aria-label="Hari sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-on-surface tabular-nums whitespace-nowrap">
              {formatDisplayDate(selectedDate)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
              className="p-1 rounded-full text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer"
              aria-label="Hari berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Link
            to="/scanner"
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-primary-soft text-on-primary text-xs sm:text-sm font-semibold hover:bg-primary transition-colors whitespace-nowrap"
          >
            <Camera className="w-4 h-4" />
            + Log Makanan
          </Link>
        </div>
      </header>

      {actionError && (
        <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
          {actionError}
        </div>
      )}

      {/* Top Bento Grid (3 Cards) */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* 1. Calorie Balance Card */}
        <div className="p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
              <Flame className="w-4 h-4 text-primary" />
              Keseimbangan Kalori
            </span>
            <span className="text-xs font-mono font-semibold text-primary-soft tabular-nums">
              {remainingCalories < 0
                ? "Melebihi target"
                : `${Math.min(100, Math.max(0, Math.round((remainingCalories / Math.max(1, calorieTarget + caloriesBurned)) * 100)))}% tersisa`}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center py-2">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg
                className="w-36 h-36 -rotate-90"
                viewBox="0 0 128 128"
                aria-hidden="true"
              >
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="9"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  fill="none"
                  stroke={remainingCalories < 0 ? "#FF897D" : "#38BDF8"}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-headline text-2xl font-bold text-on-surface tabular-nums">
                  {remainingCalories.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] font-semibold text-primary-soft">
                  {remainingCalories < 0 ? "kkal berlebih" : "kkal tersisa"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-outline-subtle/60 text-center">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-on-surface-muted">Target</span>
              <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                {calorieTarget.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-on-surface-muted">Masuk</span>
              <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                {caloriesIn.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] text-on-surface-muted">Olahraga</span>
              <span className="text-xs font-mono font-semibold text-primary tabular-nums">
                +{caloriesBurned.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Macro & Micronutrient Progress Card */}
        <div className="p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface">
              Makro &amp; Mikronutrien
            </span>
            <span className="text-[11px] font-mono text-on-surface-muted">
              Harian
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <ProgressRow
              label="Protein"
              current={data?.summary.proteinG ?? 0}
              target={proteinTarget}
            />
            <ProgressRow
              label="Karbohidrat"
              current={data?.summary.carbsG ?? 0}
              target={
                data?.profile.carbsTargetG ?? profileStore?.carbsTargetG ?? 190
              }
            />
            <ProgressRow
              label="Lemak"
              current={data?.summary.fatG ?? 0}
              target={data?.profile.fatTargetG ?? profileStore?.fatTargetG ?? 55}
            />
            <ProgressRow
              label="Serat"
              current={data?.summary.fiberG ?? 0}
              target={
                data?.profile.fiberTargetG ?? profileStore?.fiberTargetG ?? 28
              }
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1 border-t border-outline-subtle/60">
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated text-[11px] font-mono text-on-surface-muted tabular-nums">
              Natrium: {data?.summary.sodiumMg ?? 0} / 2.300 mg
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated text-[11px] font-mono text-on-surface-muted tabular-nums">
              Gula: {data?.summary.sugarG ?? 0} / 50 g
            </span>
          </div>
        </div>

        {/* 3. Today's Workout Agenda Card */}
        <div className="md:col-span-2 xl:col-span-1 p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface">
              Agenda Olahraga
            </span>
            <Dumbbell className="w-4 h-4 text-primary" />
          </div>

          <div className="flex flex-col gap-3 flex-1">
            {dailyQuery.isLoading ? (
              <p className="text-xs text-on-surface-muted py-4">
                Memuat agenda...
              </p>
            ) : workouts.length === 0 ? (
              <div className="p-4 rounded-lg bg-surface-elevated/40 border border-outline-subtle/60 text-xs text-on-surface-muted leading-relaxed">
                Hari ini jadwal pemulihan (tidak ada latihan terjadwal). Kamu
                bisa menambahkannya di halaman Jadwal Olahraga.
              </div>
            ) : (
              workouts.map((w) => (
                <div
                  key={w.scheduleId}
                  className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                    w.completed
                      ? "bg-primary-container/30 border-primary/40"
                      : "bg-surface-elevated/50 border-outline-subtle"
                  }`}
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-on-surface truncate">
                        {w.name}
                      </span>
                      {w.isLowImpact && (
                        <span className="px-2 py-0.5 rounded-full bg-primary-container text-[10px] font-semibold text-primary-soft">
                          Ramah Sendi
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-on-surface-muted font-mono tabular-nums">
                      {w.durationMinutes} menit • ~{w.estimatedCalories} kkal
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={toggleWorkoutMutation.isPending}
                    onClick={() => toggleWorkoutMutation.mutate(w.scheduleId)}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                      w.completed
                        ? "bg-primary text-on-primary border-primary"
                        : "border-outline text-on-surface-muted hover:border-primary hover:text-primary"
                    }`}
                    aria-label={
                      w.completed ? "Tandai belum selesai" : "Tandai selesai"
                    }
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <Link
            to="/workouts"
            className="text-xs font-semibold text-primary-soft hover:text-primary transition-colors"
          >
            Atur Jadwal Mingguan →
          </Link>
        </div>
      </section>

      {/* Middle Row: Weight Trend + Coach Takar Mini Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weight Log & Trend Card */}
        <div className="lg:col-span-8 p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary" />
                Tren Berat Badan (14 Hari)
              </span>
              <p className="text-xs text-on-surface-muted mt-0.5 tabular-nums">
                Saat ini{" "}
                <span className="text-on-surface font-semibold font-mono">
                  {latestWeight} kg
                </span>
                {targetWeight ? ` • Target ${targetWeight} kg` : ""}
              </p>
            </div>

            <form
              onSubmit={handleWeightSubmit}
              className="flex items-center gap-2"
            >
              <input
                type="number"
                step="0.1"
                min={30}
                max={250}
                value={weightInput}
                placeholder={String(latestWeight)}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-20 rounded-md bg-surface-elevated border border-outline-subtle px-2.5 py-1.5 text-xs font-mono text-on-surface focus:border-primary focus:outline-none tabular-nums"
                aria-label="Berat badan (kg)"
              />
              <button
                type="submit"
                disabled={weightMutation.isPending}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary-container text-primary-soft text-xs font-semibold hover:bg-primary hover:text-on-primary disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat BB
              </button>
            </form>
          </div>

          <div className="w-full h-32 rounded-lg bg-surface-elevated/40 p-3 flex items-center justify-center">
            {chartCoords.length === 0 ? (
              <p className="text-xs text-on-surface-muted">
                Belum ada catatan berat badan. Catat BB pertamamu di kanan atas.
              </p>
            ) : (
              <svg
                viewBox="0 0 300 100"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                {chartCoords.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chartPolyline}
                  />
                )}
                {chartCoords.map((pt) => (
                  <circle
                    key={pt.entry.date}
                    cx={pt.x}
                    cy={pt.y}
                    r="3.5"
                    fill="#38BDF8"
                  />
                ))}
              </svg>
            )}
          </div>
        </div>

        {/* Coach Takar Mini Card */}
        <div className="lg:col-span-4 p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center shrink-0 text-primary font-display text-sm font-bold">
                CT
              </div>
              <div>
                <p className="text-sm font-semibold text-on-surface">
                  Coach Takar
                </p>
                <p className="text-[11px] text-on-surface-muted">
                  Asisten Nutrisi &amp; Latihan
                </p>
              </div>
            </div>
            <span className="w-2 h-2 rounded-full bg-success" />
          </div>

          <p className="text-xs text-on-surface-muted leading-relaxed">
            {remainingCalories > 0
              ? `Sisa kalorimu ${remainingCalories.toLocaleString("id-ID")} kkal dengan kebutuhan protein tersisa ${remainingProtein} g. Butuh ide menu atau penyesuaian latihan?`
              : `Asupan hari ini sudah melewati target harian. Yuk konsultasi penyesuaian menu ringan untuk besok.`}
          </p>

          <Link
            to="/coach"
            className="w-full py-2.5 px-4 rounded-full bg-primary-soft text-on-primary text-xs font-semibold hover:bg-primary transition-colors inline-flex items-center justify-center gap-2"
          >
            <Bot className="w-4 h-4" />
            Tanya Coach Takar
          </Link>
        </div>
      </section>

      {/* Bottom Row: Today's Food Log Summary */}
      <section className="p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
            <Utensils className="w-4 h-4 text-primary" />
            Log Makanan ({formatDisplayDate(selectedDate)})
          </span>
          <Link
            to="/scanner"
            className="text-xs font-semibold text-primary-soft hover:text-primary"
          >
            + Scan / Tambah Makanan
          </Link>
        </div>

        {foods.length === 0 ? (
          <p className="text-xs text-on-surface-muted py-6 text-center">
            Belum ada makanan dicatat pada tanggal ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-2">
            {foods.map((food) => (
              <div
                key={food.id}
                className="p-3.5 rounded-lg bg-surface-elevated/50 border border-outline-subtle/70 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold text-primary-soft uppercase">
                    {MEAL_LABELS[food.mealType]}
                  </span>
                  <p className="text-xs font-medium text-on-surface truncate">
                    {food.foodName}
                  </p>
                  <span className="text-[11px] font-mono text-on-surface-muted tabular-nums">
                    {food.portionGrams}g • P {food.proteinG}g • K {food.carbsG}
                    g • L {food.fatG}g
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-semibold text-primary tabular-nums">
                    {food.calories} kkal
                  </span>
                  <button
                    type="button"
                    disabled={deleteFoodMutation.isPending}
                    onClick={() => deleteFoodMutation.mutate(food.id)}
                    className="p-1 text-on-surface-muted hover:text-error transition-colors cursor-pointer"
                    aria-label={`Hapus ${food.foodName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}