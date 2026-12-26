import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useProfileStore } from "../../stores/useProfileStore";

type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";

interface Micronutrients {
  sodiumMg: number;
  sugarG: number;
  potassiumMg: number;
  calciumMg: number;
  ironMg: number;
}

interface AnalyzedFoodItem {
  name: string;
  portionGrams: number;
  calories: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
  fiberG: number;
  micronutrients: Micronutrients;
}

interface AnalyzeFoodResponse {
  isMock: boolean;
  summaryNote: string;
  items: AnalyzedFoodItem[];
}

interface EditableFoodItem {
  id: string;
  name: string;
  baseGrams: number;
  currentGrams: number;
  baseCalories: number;
  baseCarbsG: number;
  baseProteinG: number;
  baseFatG: number;
  baseFiberG: number;
  baseMicros: Micronutrients;
}

const MEAL_OPTIONS: Array<{ value: MealType; label: string }> = [
  { value: "BREAKFAST", label: "Sarapan" },
  { value: "LUNCH", label: "Makan Siang" },
  { value: "DINNER", label: "Makan Malam" },
  { value: "SNACK", label: "Camilan" },
];

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultMealType(): MealType {
  const hour = new Date().getHours();
  if (hour < 10) return "BREAKFAST";
  if (hour < 15) return "LUNCH";
  if (hour < 18) return "SNACK";
  return "DINNER";
}

function scaleValue(base: number, currentGrams: number, baseGrams: number): number {
  if (baseGrams <= 0) return 0;
  return (base * currentGrams) / baseGrams;
}

export function ScannerPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profile = useProfileStore((s) => s.profile);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [contextNote, setContextNote] = useState("");
  const [isMockResult, setIsMockResult] = useState(false);
  const [summaryNote, setSummaryNote] = useState<string | null>(null);
  const [items, setItems] = useState<EditableFoodItem[]>([]);
  const [mealType, setMealType] = useState<MealType>(getDefaultMealType);
  const [showMicros, setShowMicros] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const analyzeMutation = useMutation({
    mutationFn: async (payload: { file: File; note: string }) => {
      const formData = new FormData();
      formData.append("image", payload.file);
      if (payload.note.trim()) {
        formData.append("note", payload.note.trim());
      }
      return apiFetch<AnalyzeFoodResponse>("/scanner/analyze", {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      setIsMockResult(res.isMock);
      setSummaryNote(res.summaryNote);
      setItems(
        res.items.map((item) => ({
          id: crypto.randomUUID(),
          name: item.name,
          baseGrams: item.portionGrams,
          currentGrams: item.portionGrams,
          baseCalories: item.calories,
          baseCarbsG: item.carbsG,
          baseProteinG: item.proteinG,
          baseFatG: item.fatG,
          baseFiberG: item.fiberG,
          baseMicros: item.micronutrients,
        })),
      );
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menganalisis foto makanan.",
      );
    },
  });

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const g = item.currentGrams;
        const b = item.baseGrams;
        return {
          portionGrams: acc.portionGrams + g,
          calories: acc.calories + scaleValue(item.baseCalories, g, b),
          carbsG: acc.carbsG + scaleValue(item.baseCarbsG, g, b),
          proteinG: acc.proteinG + scaleValue(item.baseProteinG, g, b),
          fatG: acc.fatG + scaleValue(item.baseFatG, g, b),
          fiberG: acc.fiberG + scaleValue(item.baseFiberG, g, b),
          sodiumMg: acc.sodiumMg + scaleValue(item.baseMicros.sodiumMg, g, b),
          sugarG: acc.sugarG + scaleValue(item.baseMicros.sugarG, g, b),
          potassiumMg:
            acc.potassiumMg + scaleValue(item.baseMicros.potassiumMg, g, b),
          calciumMg:
            acc.calciumMg + scaleValue(item.baseMicros.calciumMg, g, b),
          ironMg: acc.ironMg + scaleValue(item.baseMicros.ironMg, g, b),
        };
      },
      {
        portionGrams: 0,
        calories: 0,
        carbsG: 0,
        proteinG: 0,
        fatG: 0,
        fiberG: 0,
        sodiumMg: 0,
        sugarG: 0,
        potassiumMg: 0,
        calciumMg: 0,
        ironMg: 0,
      },
    );
  }, [items]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const foodName = items.map((i) => i.name).join(", ");
      return apiFetch("/tracker/foods", {
        method: "POST",
        body: JSON.stringify({
          mealType,
          foodName,
          portionGrams: Math.round(totals.portionGrams),
          calories: Math.round(totals.calories),
          carbsG: Math.round(totals.carbsG),
          proteinG: Math.round(totals.proteinG),
          fatG: Math.round(totals.fatG),
          fiberG: Math.round(totals.fiberG),
          micronutrients: {
            sodiumMg: Math.round(totals.sodiumMg),
            sugarG: Math.round(totals.sugarG),
            potassiumMg: Math.round(totals.potassiumMg),
            calciumMg: Math.round(totals.calciumMg),
            ironMg: Number(totals.ironMg.toFixed(1)),
          },
          loggedDate: getLocalTodayIso(),
        }),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tracker", "daily"] });
      navigate("/dashboard");
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan log makanan.",
      );
    },
  });

  const dailyTarget = profile?.dailyCalorieTarget ?? 1900;
  const targetPct = ((totals.calories / Math.max(1, dailyTarget)) * 100)
    .toFixed(1)
    .replace(".", ",");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setErrorMsg(null);
    analyzeMutation.mutate({ file, note: contextNote });
  };

  const handleAdjustGrams = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              currentGrams: Math.max(10, item.currentGrams + delta),
            }
          : item,
      ),
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
            Scanner Makanan &amp; Korektor Porsi AI
          </h1>
          <p className="text-sm text-on-surface-muted mt-1">
            Deteksi otomatis bahan makanan dengan penyesuaian gramasi akurat
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface-card border border-outline-subtle text-xs font-semibold text-primary-soft">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          {items.length > 0
            ? `${items.length} Komponen Terdeteksi`
            : "Siap Analisis Foto"}
        </span>
      </header>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
          {errorMsg}
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Photo Preview & Context Input */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {!previewUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="aspect-[4/3] w-full rounded-2xl border-2 border-dashed border-outline hover:border-primary bg-surface-card/70 flex flex-col items-center justify-center gap-3 p-6 text-center transition-colors cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center">
                <ImagePlus className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-on-surface">
                  Unggah atau Ambil Foto Makanan
                </p>
                <p className="text-xs text-on-surface-muted mt-1">
                  Format JPG, PNG, atau WebP (maks. 5 MB)
                </p>
              </div>
            </button>
          ) : (
            <div className="relative rounded-2xl overflow-hidden border border-outline-subtle bg-surface-card">
              <img
                src={previewUrl}
                alt="Preview makanan"
                className="w-full aspect-[4/3] object-cover"
              />
              {analyzeMutation.isPending && (
                <div className="absolute inset-0 bg-black/65 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-xs font-semibold text-primary-soft">
                  <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                  Menganalisis nutrisi makanan...
                </div>
              )}
              {items.length > 0 && !analyzeMutation.isPending && (
                <div className="p-3 flex flex-wrap gap-1.5 bg-surface/85 border-t border-outline-subtle/60">
                  {items.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-elevated text-[11px] font-medium text-on-surface tabular-nums"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {item.name} • {item.currentGrams}g
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={analyzeMutation.isPending}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2.5 px-4 rounded-xl border border-dashed border-outline hover:border-primary text-xs font-semibold text-on-surface flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4 text-primary" />
            {previewUrl ? "Ganti Foto atau Ambil Ulang" : "Pilih Foto Makanan"}
          </button>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Catatan Konteks Porsi (Opsional)
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={contextNote}
                onChange={(e) => setContextNote(e.target.value)}
                placeholder="Contoh: nasi setengah porsi, tanpa kulit ayam"
                className="min-w-0 flex-1 rounded-lg bg-surface-card border border-outline-subtle px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
              />
              {selectedFile && (
                <button
                  type="button"
                  disabled={analyzeMutation.isPending}
                  onClick={() =>
                    analyzeMutation.mutate({
                      file: selectedFile,
                      note: contextNote,
                    })
                  }
                  className="px-3 py-2 rounded-lg bg-primary-container text-primary-soft text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer shrink-0"
                >
                  Analisis Ulang
                </button>
              )}
            </div>
          </label>
        </section>

        {/* Right: Nutrition Summary & Portion Stepper */}
        <section className="lg:col-span-7 bg-surface-card border border-outline-subtle rounded-2xl p-4 sm:p-6 flex flex-col gap-5">
          {items.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center gap-2">
              <p className="text-sm font-semibold text-on-surface">
                Belum ada makanan dianalisis
              </p>
              <p className="text-xs text-on-surface-muted max-w-sm">
                Unggah foto makanan di sebelah kiri untuk melihat estimasi
                kalori, makronutrien, dan mikronutrien yang bisa kamu koreksi
                porsinya.
              </p>
            </div>
          ) : (
            <>
              {/* Total Energy & Daily Impact */}
              <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-outline-subtle/60">
                <div>
                  <span className="text-xs text-on-surface-muted block">
                    Total Estimasi Energi
                  </span>
                  <span className="font-display text-3xl sm:text-4xl font-bold text-primary tabular-nums">
                    {Math.round(totals.calories).toLocaleString("id-ID")} kkal
                  </span>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs text-on-surface-muted block">
                    Dampak ke Target Harian
                  </span>
                  <span className="text-sm font-semibold text-on-surface tabular-nums">
                    {targetPct}% dari {dailyTarget.toLocaleString("id-ID")} kkal
                  </span>
                </div>
              </div>

              {summaryNote && (
                <p
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    isMockResult
                      ? "bg-warning-container/25 border-warning/30 text-on-warning-container"
                      : "bg-surface-elevated/50 border-outline-subtle text-on-surface-muted"
                  }`}
                >
                  {summaryNote}
                </p>
              )}

              {/* Portion Stepper per Item */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-on-surface-muted">
                  Koreksi Porsi Tiap Bahan
                </span>
                <div className="flex flex-col divide-y divide-outline-subtle/50">
                  {items.map((item) => {
                    const itemCalories = Math.round(
                      scaleValue(
                        item.baseCalories,
                        item.currentGrams,
                        item.baseGrams,
                      ),
                    );
                    return (
                      <div
                        key={item.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-on-surface truncate">
                            {item.name}
                          </p>
                          <span className="text-xs font-mono text-primary-soft tabular-nums">
                            {itemCalories} kkal
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="inline-flex items-center gap-1 rounded-full bg-surface-elevated border border-outline-subtle px-2 py-1">
                            <button
                              type="button"
                              onClick={() => handleAdjustGrams(item.id, -10)}
                              disabled={item.currentGrams <= 10}
                              className="p-1 text-on-surface-muted hover:text-on-surface disabled:opacity-40 cursor-pointer"
                              aria-label={`Kurangi porsi ${item.name}`}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-mono font-semibold text-on-surface px-1.5 tabular-nums">
                              {Math.round(item.currentGrams)}g
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustGrams(item.id, 10)}
                              className="p-1 text-on-surface-muted hover:text-on-surface cursor-pointer"
                              aria-label={`Tambah porsi ${item.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1.5 text-on-surface-muted hover:text-error cursor-pointer"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4 Macro Readouts */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-outline-subtle/60">
                <div>
                  <span className="text-[11px] text-on-surface-muted block">
                    Karbohidrat
                  </span>
                  <span className="font-headline text-base font-bold text-on-surface tabular-nums">
                    {Math.round(totals.carbsG)}g
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-muted block">
                    Protein
                  </span>
                  <span className="font-headline text-base font-bold text-primary tabular-nums">
                    {Math.round(totals.proteinG)}g
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-muted block">
                    Lemak
                  </span>
                  <span className="font-headline text-base font-bold text-on-surface tabular-nums">
                    {Math.round(totals.fatG)}g
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-on-surface-muted block">
                    Serat
                  </span>
                  <span className="font-headline text-base font-bold text-success tabular-nums">
                    {Math.round(totals.fiberG)}g
                  </span>
                </div>
              </div>

              {/* Expandable Micronutrients */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowMicros((s) => !s)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-on-surface-muted hover:text-on-surface cursor-pointer py-1"
                >
                  <span>
                    Rincian Mikronutrien (Natrium, Gula, Kalium, Kalsium, Zat
                    Besi)
                  </span>
                  {showMicros ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>

                {showMicros && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div className="p-2.5 rounded-lg bg-surface-elevated/60">
                      <span className="text-[10px] text-on-surface-muted block">
                        Natrium
                      </span>
                      <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                        {Math.round(totals.sodiumMg)} mg
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-elevated/60">
                      <span className="text-[10px] text-on-surface-muted block">
                        Gula
                      </span>
                      <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                        {Math.round(totals.sugarG)} g
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-elevated/60">
                      <span className="text-[10px] text-on-surface-muted block">
                        Kalium
                      </span>
                      <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                        {Math.round(totals.potassiumMg)} mg
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-elevated/60">
                      <span className="text-[10px] text-on-surface-muted block">
                        Kalsium
                      </span>
                      <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                        {Math.round(totals.calciumMg)} mg
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-surface-elevated/60">
                      <span className="text-[10px] text-on-surface-muted block">
                        Zat Besi
                      </span>
                      <span className="text-xs font-mono font-semibold text-on-surface tabular-nums">
                        {totals.ironMg.toFixed(1)} mg
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Meal Type Pills */}
              <div className="flex flex-wrap gap-2">
                {MEAL_OPTIONS.map((opt) => {
                  const active = mealType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMealType(opt.value)}
                      className={`px-4 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-primary bg-primary-container/60 text-on-primary-container"
                          : "border-outline-subtle text-on-surface-muted hover:text-on-surface"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Save CTA */}
              <button
                type="button"
                disabled={saveMutation.isPending || items.length === 0}
                onClick={() => saveMutation.mutate()}
                className="w-full py-3 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                {saveMutation.isPending
                  ? "Menyimpan..."
                  : "Simpan ke Log Harian"}
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}