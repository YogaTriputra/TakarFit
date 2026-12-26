import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Dumbbell,
  Info,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../../lib/api";

type ExerciseCategory = "CARDIO" | "STRENGTH" | "MOBILITY";
type ImpactLevel = "LOW" | "MEDIUM" | "HIGH";
type FilterTab = "ALL" | "CARDIO" | "STRENGTH" | "MOBILITY" | "LOW_IMPACT";

interface CatalogExercise {
  id: string;
  slug: string;
  name: string;
  category: ExerciseCategory;
  metValue: number;
  impactLevel: ImpactLevel;
  contraindications: string[];
  description: string;
  isRisky: boolean;
  matchedLimitations: string[];
  caloriesPer30Min: number;
}

interface CatalogResponse {
  weightKg: number;
  limitations: string[];
  exercises: CatalogExercise[];
}

interface ScheduleItem {
  id: string;
  exerciseId: string;
  dayOfWeek: number;
  durationMinutes: number;
  estimatedCalories: number;
  isRisky: boolean;
  exercise: {
    id: string;
    slug: string;
    name: string;
    category: ExerciseCategory;
    metValue: number;
    impactLevel: ImpactLevel;
    description: string;
  };
}

interface ScheduleResponse {
  weightKg: number;
  limitations: string[];
  weeklyCalories: number;
  activeDayCount: number;
  recoverySafe: boolean;
  warnings: string[];
  items: ScheduleItem[];
}

const DAYS: Array<{ dayOfWeek: number; label: string }> = [
  { dayOfWeek: 1, label: "Senin" },
  { dayOfWeek: 2, label: "Selasa" },
  { dayOfWeek: 3, label: "Rabu" },
  { dayOfWeek: 4, label: "Kamis" },
  { dayOfWeek: 5, label: "Jumat" },
  { dayOfWeek: 6, label: "Sabtu" },
  { dayOfWeek: 7, label: "Minggu" },
];

const IMPACT_LABELS: Record<ImpactLevel, string> = {
  LOW: "Low Impact",
  MEDIUM: "Medium Impact",
  HIGH: "High Impact",
};

function getTodayDayOfWeek(): number {
  const jsDay = new Date().getDay(); // 0 = Minggu .. 6 = Sabtu
  return jsDay === 0 ? 7 : jsDay;
}

function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return 30;
  return Math.min(240, Math.max(5, Math.round(value)));
}

function DurationStepper({
  minutes,
  disabled,
  onCommit,
}: {
  minutes: number;
  disabled: boolean;
  onCommit: (nextMinutes: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = parseInt(draft, 10);
    setDraft(null);
    if (!Number.isFinite(parsed)) return;
    const clamped = clampMinutes(parsed);
    if (clamped !== minutes) {
      onCommit(clamped);
    }
  };

  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-surface-elevated border border-outline-subtle px-2 py-1">
      <button
        type="button"
        disabled={disabled || minutes <= 5}
        onClick={() => onCommit(clampMinutes(minutes - 5))}
        className="p-1 rounded-full text-on-surface-muted hover:text-on-surface disabled:opacity-40 cursor-pointer"
        aria-label="Kurangi durasi 5 menit"
      >
        <Minus className="w-3 h-3" />
      </button>
      <input
        type="number"
        min={5}
        max={240}
        disabled={disabled}
        value={draft ?? String(minutes)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commitDraft}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            setDraft(null);
          }
        }}
        className="w-11 bg-transparent text-center text-xs font-mono font-semibold text-on-surface tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        aria-label="Durasi latihan dalam menit"
      />
      <span className="text-[11px] font-mono text-on-surface-muted pr-1">
        mnt
      </span>
      <button
        type="button"
        disabled={disabled || minutes >= 240}
        onClick={() => onCommit(clampMinutes(minutes + 5))}
        className="p-1 rounded-full text-on-surface-muted hover:text-on-surface disabled:opacity-40 cursor-pointer"
        aria-label="Tambah durasi 5 menit"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}

export function WorkoutsPage() {
  const queryClient = useQueryClient();
  const todayDayOfWeek = getTodayDayOfWeek();

  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [pickingExerciseId, setPickingExerciseId] = useState<string | null>(
    null,
  );
  const [pickDuration, setPickDuration] = useState(30);
  const [actionError, setActionError] = useState<string | null>(null);

  const catalogQuery = useQuery({
    queryKey: ["workouts", "catalog"],
    queryFn: () => apiFetch<CatalogResponse>("/workouts/catalog"),
  });

  const scheduleQuery = useQuery({
    queryKey: ["workouts", "schedule"],
    queryFn: () => apiFetch<ScheduleResponse>("/workouts/schedule"),
  });

  const saveMutation = useMutation({
    mutationFn: (
      items: Array<{
        exerciseId: string;
        dayOfWeek: number;
        durationMinutes: number;
      }>,
    ) =>
      apiFetch<ScheduleResponse>("/workouts/schedule", {
        method: "PUT",
        body: JSON.stringify({ items }),
      }),
    onSuccess: (updatedSchedule) => {
      setActionError(null);
      queryClient.setQueryData(["workouts", "schedule"], updatedSchedule);
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal menyimpan jadwal.",
      );
    },
  });

  const currentItems = useMemo(
    () => scheduleQuery.data?.items ?? [],
    [scheduleQuery.data?.items],
  );

  const filteredExercises = useMemo(() => {
    const list = catalogQuery.data?.exercises ?? [];
    const q = search.trim().toLowerCase();

    return list.filter((ex) => {
      if (filterTab === "CARDIO" && ex.category !== "CARDIO") return false;
      if (filterTab === "STRENGTH" && ex.category !== "STRENGTH") return false;
      if (filterTab === "MOBILITY" && ex.category !== "MOBILITY") return false;
      if (filterTab === "LOW_IMPACT" && ex.impactLevel !== "LOW") return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q)
      );
    });
  }, [catalogQuery.data?.exercises, filterTab, search]);

  const riskyCatalogItems = useMemo(
    () => (catalogQuery.data?.exercises ?? []).filter((ex) => ex.isRisky),
    [catalogQuery.data?.exercises],
  );

  const persistItems = (
    nextItems: Array<{
      exerciseId: string;
      dayOfWeek: number;
      durationMinutes: number;
    }>,
  ) => {
    saveMutation.mutate(nextItems);
  };

  const handleAddToDay = (exerciseId: string, dayOfWeek: number) => {
    const durationMinutes = clampMinutes(pickDuration);
    const next = [
      ...currentItems.map((i) => ({
        exerciseId: i.exerciseId,
        dayOfWeek: i.dayOfWeek,
        durationMinutes: i.durationMinutes,
      })),
      { exerciseId, dayOfWeek, durationMinutes },
    ];
    setPickingExerciseId(null);
    persistItems(next);
  };

  const handleSetDuration = (itemId: string, nextMinutes: number) => {
    const clamped = clampMinutes(nextMinutes);
    const next = currentItems.map((i) => ({
      exerciseId: i.exerciseId,
      dayOfWeek: i.dayOfWeek,
      durationMinutes: i.id === itemId ? clamped : i.durationMinutes,
    }));
    persistItems(next);
  };

  const handleRemoveItem = (itemId: string) => {
    const next = currentItems
      .filter((i) => i.id !== itemId)
      .map((i) => ({
        exerciseId: i.exerciseId,
        dayOfWeek: i.dayOfWeek,
        durationMinutes: i.durationMinutes,
      }));
    persistItems(next);
  };

  const schedule = scheduleQuery.data;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
            Perencana Olahraga Mingguan
          </h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Akumulasi pembakaran kalori &amp; proteksi sendi berbasis MET
          </p>
          <p className="text-[11px] text-on-surface-muted/85 mt-1.5 inline-flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>
              <strong className="text-primary-soft">MET</strong> = tingkat
              intensitas energi dibanding duduk diam (Kalori = MET × BB × jam).
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-muted">
              Akumulasi Mingguan
            </span>
            <span className="font-headline text-lg font-bold text-primary tabular-nums">
              {(schedule?.weeklyCalories ?? 0).toLocaleString("id-ID")}{" "}
              kkal/minggu
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-on-surface-muted">
              Total Hari Aktif
            </span>
            <span className="font-headline text-lg font-bold text-on-surface tabular-nums">
              {schedule?.activeDayCount ?? 0} hari/minggu
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
              schedule?.recoverySafe !== false
                ? "bg-success-container/60 border-success/40 text-success"
                : "bg-warning-container/60 border-warning/40 text-warning"
            }`}
          >
            {schedule?.recoverySafe !== false ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                Jeda Pemulihan Aman
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5" />
                Perlu Penyesuaian
              </>
            )}
          </div>
        </div>
      </header>

      {actionError && (
        <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
          {actionError}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: MET Exercise Catalog */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Joint Safety Caution Banner */}
          {riskyCatalogItems.length > 0 && (
            <div className="p-4 rounded-xl bg-warning-container/35 border border-warning/40 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <p className="text-xs text-on-warning-container leading-relaxed">
                Berdasarkan keluhan tubuhmu,{" "}
                <span className="font-semibold">
                  {riskyCatalogItems.map((r) => r.name).join(", ")}
                </span>{" "}
                ditandai berisiko. Disarankan memilih opsi{" "}
                <span className="font-semibold">Low-Impact</span> seperti Renang
                atau Jalan Cepat.
              </p>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari latihan (renang, jalan cepat, gym...)"
              className="w-full rounded-full bg-surface-card border border-outline-subtle pl-10 pr-4 py-2.5 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "CARDIO", label: "Kardio" },
                { id: "STRENGTH", label: "Kekuatan" },
                { id: "MOBILITY", label: "Mobilitas" },
                { id: "LOW_IMPACT", label: "Low-Impact" },
              ] as const
            ).map((tab) => {
              const active = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary-soft text-on-primary"
                      : "bg-surface-card border border-outline-subtle text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Exercise List */}
          <div className="flex flex-col divide-y divide-outline-subtle/50 bg-surface-card/60 border border-outline-subtle rounded-2xl px-4 lg:max-h-[640px] lg:overflow-y-auto">
            {catalogQuery.isLoading ? (
              <p className="py-8 text-center text-xs text-on-surface-muted">
                Memuat katalog olahraga...
              </p>
            ) : filteredExercises.length === 0 ? (
              <p className="py-8 text-center text-xs text-on-surface-muted">
                Tidak ada olahraga yang cocok dengan pencarianmu.
              </p>
            ) : (
              filteredExercises.map((ex) => {
                const isPicking = pickingExerciseId === ex.id;
                return (
                  <div key={ex.id} className="py-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            ex.isRisky
                              ? "bg-warning-container/60 text-warning"
                              : "bg-primary-container/60 text-primary"
                          }`}
                        >
                          {ex.category === "STRENGTH" ? (
                            <Dumbbell className="w-4 h-4" />
                          ) : ex.category === "MOBILITY" ? (
                            <Sparkles className="w-4 h-4" />
                          ) : (
                            <Activity className="w-4 h-4" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-on-surface">
                              {ex.name}
                            </span>
                            <span
                              className={`font-mono text-[11px] font-medium ${
                                ex.isRisky ? "text-warning" : "text-primary-soft"
                              }`}
                            >
                              MET {ex.metValue}
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-muted mt-0.5 leading-relaxed">
                            {ex.description} • {IMPACT_LABELS[ex.impactLevel]}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setPickingExerciseId(isPicking ? null : ex.id)
                        }
                        className="shrink-0 px-3 py-1.5 rounded-full border border-outline hover:border-primary text-xs font-semibold text-on-surface hover:text-primary transition-colors cursor-pointer"
                      >
                        {isPicking ? "Batal" : "+ Tambah"}
                      </button>
                    </div>

                    {/* Quick Day & Custom Duration Picker */}
                    {isPicking && (
                      <div className="pl-0 sm:pl-12 flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-on-surface-muted">
                            Durasi (5–240 mnt):
                          </span>
                          <input
                            type="number"
                            min={5}
                            max={240}
                            value={pickDuration}
                            onChange={(e) =>
                              setPickDuration(Number(e.target.value))
                            }
                            className="w-16 rounded-md bg-surface-elevated border border-outline-subtle px-2 py-1 text-xs font-mono text-on-surface tabular-nums focus:border-primary focus:outline-none"
                          />
                          <span className="text-[11px] text-on-surface-muted">
                            menit
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-on-surface-muted mr-1">
                            Pilih hari:
                          </span>
                          {DAYS.map((d) => (
                            <button
                              key={d.dayOfWeek}
                              type="button"
                              disabled={saveMutation.isPending}
                              onClick={() => handleAddToDay(ex.id, d.dayOfWeek)}
                              className="px-2.5 py-1 rounded-md bg-surface-elevated hover:bg-primary hover:text-on-primary text-[11px] font-semibold text-on-surface transition-colors cursor-pointer"
                            >
                              {d.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Weekly Schedule (Senin - Minggu) */}
        <section className="lg:col-span-7 bg-surface-card border border-outline-subtle rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Jadwal Mingguan (Senin – Minggu)
              </h2>
              <p className="text-xs text-on-surface-muted mt-0.5">
                Sesuaikan durasi tiap sesi untuk melihat akumulasi kalori
                mingguan
              </p>
            </div>
            {saveMutation.isPending && (
              <span className="text-xs font-mono text-primary-soft">
                Menyimpan...
              </span>
            )}
          </div>

          {/* Schedule Safety Warnings */}
          {schedule && schedule.warnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-warning-container/30 border border-warning/40 flex flex-col gap-1.5">
              {schedule.warnings.map((w, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-xs text-on-warning-container"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {scheduleQuery.isLoading ? (
            <p className="py-10 text-center text-xs text-on-surface-muted">
              Memuat jadwal mingguan...
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-outline-subtle/50">
              {DAYS.map(({ dayOfWeek, label }) => {
                const dayItems = currentItems.filter(
                  (item) => item.dayOfWeek === dayOfWeek,
                );
                const isToday = dayOfWeek === todayDayOfWeek;

                if (dayItems.length === 0) {
                  return (
                    <div
                      key={dayOfWeek}
                      className="py-3.5 px-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`w-16 text-xs font-semibold shrink-0 ${
                            isToday ? "text-primary" : "text-on-surface-muted"
                          }`}
                        >
                          {label}
                        </span>
                        <span className="text-xs text-on-surface-muted flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-success" />
                          Hari Pemulihan — Jeda pemulihan otot &amp; sendi
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-success-container/60 text-success text-[11px] font-semibold shrink-0">
                        Pemulihan
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={dayOfWeek}
                    className={`py-3.5 px-3 rounded-xl flex flex-col gap-2.5 ${
                      isToday ? "bg-surface-elevated/45" : ""
                    }`}
                  >
                    {dayItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                          <span
                            className={`w-14 sm:w-16 text-xs font-semibold shrink-0 pt-0.5 sm:pt-0 ${
                              isToday ? "text-primary" : "text-on-surface-muted"
                            }`}
                          >
                            {idx === 0 ? label : ""}
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-on-surface">
                                {item.exercise.name}
                              </span>
                              {isToday && idx === 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-primary-container text-[10px] font-semibold text-primary-soft">
                                  Hari Ini
                                </span>
                              )}
                              {item.isRisky && (
                                <span className="px-2 py-0.5 rounded-full bg-warning-container text-[10px] font-semibold text-warning">
                                  Hati-hati Sendi
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-on-surface-muted font-mono">
                              {IMPACT_LABELS[item.exercise.impactLevel]} • MET{" "}
                              {item.exercise.metValue}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-17 sm:pl-0">
                          {/* Duration Stepper & Direct Input */}
                          <DurationStepper
                            minutes={item.durationMinutes}
                            disabled={saveMutation.isPending}
                            onCommit={(nextMinutes) =>
                              handleSetDuration(item.id, nextMinutes)
                            }
                          />

                          <span className="sm:w-20 text-right text-sm font-mono font-semibold text-primary tabular-nums">
                            {item.estimatedCalories} kkal
                          </span>

                          <button
                            type="button"
                            disabled={saveMutation.isPending}
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1.5 rounded-lg text-on-surface-muted hover:text-error hover:bg-surface-elevated transition-colors cursor-pointer"
                            aria-label={`Hapus ${item.exercise.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}