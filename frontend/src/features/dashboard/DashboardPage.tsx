import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  Check,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Trash2,
  Utensils,
} from "lucide-react";
import { useProfileStore } from "../../stores/useProfileStore";
import {
  getTodayIso,
  useTrackerStore,
  type MealType,
} from "../../stores/useTrackerStore";

const MEAL_LABELS: Record<MealType, string> = {
  BREAKFAST: "Sarapan",
  LUNCH: "Makan Siang",
  DINNER: "Makan Malam",
  SNACK: "Camilan",
};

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
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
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
  const profile = useProfileStore((s) => s.profile);
  const {
    foodLogs,
    todayWorkouts,
    weightLogs,
    toggleWorkoutCompleted,
    addWeightLog,
    removeFoodLog,
  } = useTrackerStore();

  const todayIso = getTodayIso();
  const [weightInput, setWeightInput] = useState(
    () => String(weightLogs[weightLogs.length - 1]?.weightKg ?? profile?.weightKg ?? 74),
  );

  const todayFoods = useMemo(
    () => foodLogs.filter((f) => f.loggedDate === todayIso),
    [foodLogs, todayIso],
  );

  const totals = useMemo(() => {
    return todayFoods.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        proteinG: acc.proteinG + item.proteinG,
        carbsG: acc.carbsG + item.carbsG,
        fatG: acc.fatG + item.fatG,
        fiberG: acc.fiberG + item.fiberG,
        sodiumMg: acc.sodiumMg + item.sodiumMg,
        sugarG: acc.sugarG + item.sugarG,
      }),
      {
        calories: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
        fiberG: 0,
        sodiumMg: 0,
        sugarG: 0,
      },
    );
  }, [todayFoods]);

  const burnedCalories = useMemo(
    () =>
      todayWorkouts
        .filter((w) => w.completed)
        .reduce((sum, w) => sum + w.estimatedCalories, 0),
    [todayWorkouts],
  );

  const calorieTarget = profile?.dailyCalorieTarget ?? 1900;
  const remainingCalories = calorieTarget + burnedCalories - totals.calories;
  const ringRatio = Math.min(
    1,
    Math.max(0, totals.calories / Math.max(1, calorieTarget + burnedCalories)),
  );
  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference * (1 - ringRatio);

  // SVG weight trend coordinates
  const chartPoints = useMemo(() => {
    if (weightLogs.length === 0) return "";
    const weights = weightLogs.map((w) => w.weightKg);
    const minW = Math.min(...weights) - 0.5;
    const maxW = Math.max(...weights) + 0.5;
    const span = Math.max(0.5, maxW - minW);

    return weightLogs
      .map((entry, idx) => {
        const x =
          weightLogs.length === 1 ? 150 : (idx / (weightLogs.length - 1)) * 280 + 10;
        const y = 90 - ((entry.weightKg - minW) / span) * 70;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [weightLogs]);

  const latestWeight = weightLogs[weightLogs.length - 1]?.weightKg ?? profile?.weightKg ?? 74;

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (!Number.isFinite(parsed) || parsed < 30 || parsed > 250) return;
    addWeightLog(Number(parsed.toFixed(1)));
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-primary-soft">
            {new Date().toLocaleDateString("id-ID", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface mt-0.5">
            Dashboard Harian
          </h1>
        </div>

        <Link
          to="/scanner"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
        >
          <Camera className="w-4 h-4" />
          + Log Makanan
        </Link>
      </header>

      {/* Top Bento Grid (3 Cards) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Calorie Balance Card */}
        <div className="p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface">Keseimbangan Kalori</span>
            <Flame className="w-4 h-4 text-primary" />
          </div>

          <div className="flex items-center gap-5">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                <circle cx="64" cy="64" r="54" fill="none" stroke="#1E293B" strokeWidth="9" />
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
                <span className="font-headline text-xl font-bold text-on-surface tabular-nums">
                  {remainingCalories.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] font-semibold text-primary-soft">
                  {remainingCalories < 0 ? "kkal berlebih" : "kkal tersisa"}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-xs flex-1">
              <div className="flex justify-between">
                <span className="text-on-surface-muted">Target</span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {calorieTarget.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-muted">Masuk</span>
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  {totals.calories.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-muted">Olahraga</span>
                <span className="font-mono font-semibold text-primary tabular-nums">
                  +{burnedCalories.toLocaleString("id-ID")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Macro & Micronutrient Progress Card */}
        <div className="p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface">Makro &amp; Mikronutrien</span>
            <span className="text-[11px] font-mono text-on-surface-muted">Harian</span>
          </div>

          <div className="flex flex-col gap-3">
            <ProgressRow
              label="Protein"
              current={totals.proteinG}
              target={profile?.proteinTargetG ?? 120}
            />
            <ProgressRow
              label="Karbohidrat"
              current={totals.carbsG}
              target={profile?.carbsTargetG ?? 190}
            />
            <ProgressRow
              label="Lemak"
              current={totals.fatG}
              target={profile?.fatTargetG ?? 55}
            />
            <ProgressRow
              label="Serat"
              current={totals.fiberG}
              target={profile?.fiberTargetG ?? 28}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1 border-t border-outline-subtle/60">
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated text-[11px] font-mono text-on-surface-muted">
              Natrium: {Math.round(totals.sodiumMg)} / 2.300 mg
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface-elevated text-[11px] font-mono text-on-surface-muted">
              Gula: {Math.round(totals.sugarG)} / 50 g
            </span>
          </div>
        </div>

        {/* 3. Today's Workout Agenda Card */}
        <div className="p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface">Agenda Olahraga Hari Ini</span>
            <Dumbbell className="w-4 h-4 text-primary" />
          </div>

          <div className="flex flex-col gap-3 flex-1">
            {todayWorkouts.map((w) => (
              <div
                key={w.id}
                className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                  w.completed
                    ? "bg-primary-container/30 border-primary/40"
                    : "bg-surface-elevated/50 border-outline-subtle"
                }`}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-on-surface">{w.name}</span>
                    {w.isLowImpact && (
                      <span className="px-2 py-0.5 rounded-full bg-primary-container text-[10px] font-semibold text-primary-soft">
                        Ramah Sendi
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-on-surface-muted font-mono">
                    {w.durationMinutes} menit • ~{w.estimatedCalories} kkal
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWorkoutCompleted(w.id)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                    w.completed
                      ? "bg-primary text-on-primary border-primary"
                      : "border-outline text-on-surface-muted hover:border-primary hover:text-primary"
                  }`}
                  aria-label={w.completed ? "Tandai belum selesai" : "Tandai selesai"}
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <Link
            to="/workouts"
            className="text-xs font-semibold text-primary-soft hover:text-primary transition-colors"
          >
            Atur Jadwal Mingguan →
          </Link>
        </div>
      </section>

      {/* Bottom Row (2 Balanced Cards — Clean, No AI Widget) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weight Log & Trend Card */}
        <div className="lg:col-span-7 p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary" />
                Tren Berat Badan
              </span>
              <p className="text-xs text-on-surface-muted mt-0.5">
                Saat ini{" "}
                <span className="text-on-surface font-semibold font-mono">{latestWeight} kg</span>
                {profile?.targetWeightKg ? ` • Target ${profile.targetWeightKg} kg` : ""}
              </p>
            </div>

            <form onSubmit={handleWeightSubmit} className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                min={30}
                max={250}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-20 rounded-md bg-surface-elevated border border-outline-subtle px-2.5 py-1.5 text-xs font-mono text-on-surface focus:border-primary focus:outline-none"
                aria-label="Berat badan hari ini (kg)"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-primary-container text-primary-soft text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat BB
              </button>
            </form>
          </div>

          {/* Minimal SVG Line Chart */}
          <div className="w-full h-32 rounded-lg bg-surface-elevated/40 p-3 flex items-center justify-center">
            <svg viewBox="0 0 300 100" className="w-full h-full overflow-visible" aria-hidden="true">
              <polyline
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartPoints}
              />
            </svg>
          </div>
        </div>

        {/* Today's Food Log Summary Card */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
              <Utensils className="w-4 h-4 text-primary" />
              Log Makanan Hari Ini
            </span>
            <Link
              to="/scanner"
              className="text-xs font-semibold text-primary-soft hover:text-primary"
            >
              + Tambah
            </Link>
          </div>

          {todayFoods.length === 0 ? (
            <p className="text-xs text-on-surface-muted py-6 text-center">
              Belum ada makanan dicatat hari ini.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5 max-h-44 overflow-y-auto pr-2">
              {todayFoods.map((food) => (
                <div
                  key={food.id}
                  className="p-3 rounded-lg bg-surface-elevated/50 border border-outline-subtle/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold text-primary-soft uppercase">
                      {MEAL_LABELS[food.mealType]}
                    </span>
                    <p className="text-xs font-medium text-on-surface truncate">
                      {food.foodName}
                    </p>
                    <span className="text-[11px] font-mono text-on-surface-muted">
                      {food.portionGrams}g • P {food.proteinG}g
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono font-semibold text-primary">
                      {food.calories} kkal
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFoodLog(food.id)}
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
        </div>
      </section>
    </div>
  );
}
