import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Check,
  RotateCcw,
  Send,
  Utensils,
} from "lucide-react";
import { apiFetch } from "../../lib/api";

type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";

interface SuggestedMeal {
  name: string;
  portionGrams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  mealType: MealType;
}

interface SuggestedWorkoutSwap {
  exerciseId: string;
  exerciseName: string;
  durationMinutes: number;
  estimatedCalories: number;
  reason: string;
}

interface ChatMessageItem {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  contextSnapshot?: {
    suggestedMeals?: SuggestedMeal[];
    suggestedWorkoutSwap?: SuggestedWorkoutSwap | null;
  } | null;
  createdAt: string;
}

interface CoachContextResponse {
  context: {
    targetCalories: number;
    caloriesRemaining: number;
    proteinRemainingG: number;
    limitationLabels: string[];
    workoutsToday: Array<{
      scheduleId: string;
      exerciseId: string;
      name: string;
      durationMinutes: number;
      estimatedCalories: number;
    }>;
  };
  messages: ChatMessageItem[];
}

const QUICK_REPLIES = [
  "Saran makan malam sesuai sisa kalori",
  "Lutut agak pegal, ganti jadwal hari ini",
  "Evaluasi nutrisi & target kalori saya hari ini",
];

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function CoachPage() {
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [input, setInput] = useState("");
  const [loggedMeals, setLoggedMeals] = useState<Record<string, boolean>>({});
  const [appliedSwaps, setAppliedSwaps] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const coachQuery = useQuery({
    queryKey: ["coach", "context"],
    queryFn: () => apiFetch<CoachContextResponse>("/coach/context"),
  });

  const sendMutation = useMutation({
    mutationFn: (message: string) =>
      apiFetch<ChatMessageItem>("/coach/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      }),
    onSuccess: () => {
      setActionError(null);
      setInput("");
      void queryClient.invalidateQueries({ queryKey: ["coach", "context"] });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal mengirim pesan ke Coach.",
      );
    },
  });

  const logMealMutation = useMutation({
    mutationFn: ({ meal }: { key: string; meal: SuggestedMeal }) =>
      apiFetch("/tracker/foods", {
        method: "POST",
        body: JSON.stringify({
          mealType: meal.mealType ?? "DINNER",
          foodName: meal.name,
          portionGrams: meal.portionGrams,
          calories: meal.calories,
          carbsG: meal.carbsG,
          proteinG: meal.proteinG,
          fatG: meal.fatG,
          fiberG: meal.fiberG,
          loggedDate: getLocalTodayIso(),
        }),
      }),
    onSuccess: (_data, variables) => {
      setActionError(null);
      setLoggedMeals((prev) => ({ ...prev, [variables.key]: true }));
      void queryClient.invalidateQueries({ queryKey: ["tracker", "daily"] });
      void queryClient.invalidateQueries({ queryKey: ["coach", "context"] });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal mencatat menu ke log.",
      );
    },
  });

  const swapMutation = useMutation({
    mutationFn: ({ swap }: { key: string; swap: SuggestedWorkoutSwap }) =>
      apiFetch("/coach/apply-workout-swap", {
        method: "POST",
        body: JSON.stringify({
          exerciseId: swap.exerciseId,
          durationMinutes: swap.durationMinutes,
        }),
      }),
    onSuccess: (_data, variables) => {
      setActionError(null);
      setAppliedSwaps((prev) => ({ ...prev, [variables.key]: true }));
      void queryClient.invalidateQueries({ queryKey: ["workouts", "schedule"] });
      void queryClient.invalidateQueries({ queryKey: ["tracker", "daily"] });
      void queryClient.invalidateQueries({ queryKey: ["coach", "context"] });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Gagal mengganti jadwal latihan.",
      );
    },
  });

  const clearMutation = useMutation({
    mutationFn: () => apiFetch("/coach/history", { method: "DELETE" }),
    onSuccess: () => {
      setLoggedMeals({});
      setAppliedSwaps({});
      void queryClient.invalidateQueries({ queryKey: ["coach", "context"] });
    },
  });

  const messages = coachQuery.data?.messages ?? [];
  const ctx = coachQuery.data?.context;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, sendMutation.isPending]);

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendMutation.isPending) return;
    sendMutation.mutate(trimmed);
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100dvh-10rem)] md:h-[calc(100dvh-4rem)] flex flex-col gap-3 sm:gap-4">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-outline-subtle/60">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center shrink-0 text-primary font-display font-bold">
            CT
          </div>
          <div>
            <h1 className="font-headline text-xl font-bold text-on-surface">
              Coach Takar
            </h1>
            <p className="text-xs text-on-surface-muted">
              Konsultasi nutrisi &amp; penyesuaian jadwal sendi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container/60 border border-success/40 text-xs font-semibold text-success">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            Siap Membantu
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              disabled={clearMutation.isPending}
              onClick={() => clearMutation.mutate()}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-outline-subtle text-xs text-on-surface-muted hover:text-on-surface hover:border-outline cursor-pointer"
              title="Mulai obrolan baru"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </header>

      {/* Context Bar */}
      {ctx && (
        <div className="px-4 py-2.5 rounded-xl bg-surface-card border border-outline-subtle/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="text-on-surface-muted font-semibold">Konteks:</span>
          <span className="font-mono text-on-surface tabular-nums">
            Target {ctx.targetCalories.toLocaleString("id-ID")} kkal
          </span>
          <span className="text-on-surface-muted">•</span>
          <span className="font-mono text-primary font-semibold tabular-nums">
            Sisa {ctx.caloriesRemaining.toLocaleString("id-ID")} kkal
          </span>
          <span className="text-on-surface-muted">•</span>
          <span className="font-mono text-primary-soft tabular-nums">
            Sisa Protein {ctx.proteinRemainingG} g
          </span>
          {ctx.workoutsToday.length > 0 && (
            <>
              <span className="text-on-surface-muted">•</span>
              <span className="text-on-surface">
                {ctx.workoutsToday[0].name} ({ctx.workoutsToday[0].durationMinutes}{" "}
                mnt)
              </span>
            </>
          )}
          {ctx.limitationLabels.length > 0 && (
            <>
              <span className="text-on-surface-muted">•</span>
              <span className="text-warning font-semibold">
                Batasan: {ctx.limitationLabels.join(", ")}
              </span>
            </>
          )}
        </div>
      )}

      {actionError && (
        <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
          {actionError}
        </div>
      )}

      {/* Chat History */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto pr-2 flex flex-col gap-5 py-2"
      >
        {coachQuery.isLoading ? (
          <p className="text-xs text-on-surface-muted text-center py-10">
            Menyiapkan konteks Coach Takar...
          </p>
        ) : messages.length === 0 ? (
          <div className="border-l-2 border-primary pl-4 py-1 flex flex-col gap-2 max-w-2xl">
            <span className="text-xs font-semibold text-primary-soft">
              Coach Takar
            </span>
            <p className="text-sm text-on-surface leading-relaxed">
              Halo! Saya sudah membaca profil tubuh, sisa kalorimu hari ini (
              <span className="font-semibold text-primary tabular-nums">
                {ctx?.caloriesRemaining.toLocaleString("id-ID") ?? "—"} kkal
              </span>
              ), dan jadwal latihanmu. Mau tanya ide makan malam atau sesuaikan
              jadwal olahraga?
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === "USER") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-xl rounded-2xl bg-surface-elevated border border-outline-subtle/60 px-4 py-3 text-sm text-on-surface leading-relaxed">
                    {msg.content}
                  </div>
                </div>
              );
            }

            const meals = msg.contextSnapshot?.suggestedMeals ?? [];
            const swap = msg.contextSnapshot?.suggestedWorkoutSwap ?? null;
            const swapKey = `${msg.id}-swap`;

            return (
              <div
                key={msg.id}
                className="border-l-2 border-primary pl-4 py-1 flex flex-col gap-3 max-w-3xl"
              >
                <span className="text-xs font-semibold text-primary-soft">
                  Coach Takar
                </span>
                <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
                  {msg.content}
                </p>

                {/* Meal Suggestions Action Cards */}
                {meals.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {meals.map((meal, idx) => {
                      const mealKey = `${msg.id}-meal-${idx}`;
                      const isLogged = Boolean(loggedMeals[mealKey]);
                      return (
                        <div
                          key={mealKey}
                          className="p-3.5 rounded-xl bg-surface-card border border-outline-subtle flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-semibold text-on-surface">
                              <Utensils className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="truncate">{meal.name}</span>
                            </div>
                            <p className="text-xs font-mono text-primary-soft mt-1 tabular-nums">
                              {meal.calories} kkal • {meal.proteinG}g Protein •{" "}
                              {meal.portionGrams}g
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={isLogged || logMealMutation.isPending}
                            onClick={() =>
                              logMealMutation.mutate({ key: mealKey, meal })
                            }
                            className={`self-start px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                              isLogged
                                ? "bg-success-container/60 border-success/40 text-success"
                                : "border-outline hover:border-primary text-on-surface hover:text-primary"
                            }`}
                          >
                            {isLogged ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Dicatat ke Log
                              </>
                            ) : (
                              "Pilih Menu Ini"
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Workout Swap Action Card */}
                {swap && (
                  <div className="p-4 rounded-xl bg-surface-card border border-outline-subtle flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <ArrowLeftRight className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-on-surface">
                          Ganti ke: {swap.exerciseName} ({swap.durationMinutes}{" "}
                          mnt)
                        </p>
                        <p className="text-xs text-on-surface-muted mt-0.5 tabular-nums">
                          ~{swap.estimatedCalories} kkal • {swap.reason}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        Boolean(appliedSwaps[swapKey]) || swapMutation.isPending
                      }
                      onClick={() =>
                        swapMutation.mutate({ key: swapKey, swap })
                      }
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        appliedSwaps[swapKey]
                          ? "bg-success-container/60 border border-success/40 text-success"
                          : "bg-primary-soft text-on-primary hover:bg-primary"
                      }`}
                    >
                      {appliedSwaps[swapKey] ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Jadwal Diperbarui
                        </>
                      ) : (
                        "Terapkan ke Jadwal"
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}

        {sendMutation.isPending && (
          <div className="border-l-2 border-primary/50 pl-4 py-1 text-xs text-primary-soft">
            Coach Takar sedang menyusun jawaban...
          </div>
        )}
      </div>

      {/* Quick Replies & Chat Input */}
      <div className="pt-2 border-t border-outline-subtle/50 flex flex-col gap-2.5 sm:gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {QUICK_REPLIES.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sendMutation.isPending}
              onClick={() => handleSend(prompt)}
              className="whitespace-nowrap shrink-0 px-3.5 py-1.5 rounded-full bg-surface-card border border-outline-subtle hover:border-primary text-[11px] sm:text-xs text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanya Coach Takar tentang kalori atau latihan..."
            className="min-w-0 flex-1 rounded-full bg-surface-card border border-outline-subtle px-4 sm:px-5 py-2.5 sm:py-3 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={sendMutation.isPending || !input.trim()}
            className="w-11 h-11 rounded-full bg-primary-soft text-on-primary hover:bg-primary disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Kirim pesan"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}