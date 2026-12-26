import { useState } from "react";
import { Check, Plus, X } from "lucide-react";

const PHYSICAL_LIMITATION_PRESETS: Array<{
  value: string;
  label: string;
}> = [
  { value: "KNEE_PAIN", label: "Nyeri Lutut" },
  { value: "LOWER_BACK", label: "Punggung Bawah" },
  { value: "SHOULDER_PAIN", label: "Cedera Bahu" },
  { value: "ANKLE_PAIN", label: "Cedera Pergelangan Kaki" },
  { value: "WRIST_PAIN", label: "Nyeri Pergelangan Tangan" },
  { value: "ASTHMA", label: "Asma / Napas Pendek" },
  { value: "HYPERTENSION", label: "Hipertensi / Jantung" },
];

const PRESET_CODES = new Set(PHYSICAL_LIMITATION_PRESETS.map((p) => p.value));

interface LimitationsPickerProps {
  value: string[];
  onChange: (next: string[]) => void;
}

export function LimitationsPicker({ value, onChange }: LimitationsPickerProps) {
  const [customInput, setCustomInput] = useState("");

  const customItems = value.filter((item) => !PRESET_CODES.has(item));

  const togglePreset = (code: string) => {
    onChange(
      value.includes(code)
        ? value.filter((x) => x !== code)
        : [...value, code],
    );
  };

  const addCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;

    const alreadyExists = value.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    const matchesPresetLabel = PHYSICAL_LIMITATION_PRESETS.find(
      (p) => p.label.toLowerCase() === trimmed.toLowerCase(),
    );

    if (matchesPresetLabel) {
      if (!value.includes(matchesPresetLabel.value)) {
        onChange([...value, matchesPresetLabel.value]);
      }
      setCustomInput("");
      return;
    }

    if (!alreadyExists) {
      onChange([...value, trimmed]);
    }
    setCustomInput("");
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {PHYSICAL_LIMITATION_PRESETS.map((item) => {
          const active = value.includes(item.value);
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => togglePreset(item.value)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "border-primary bg-primary-container/60 text-on-primary-container"
                  : "border-outline-subtle text-on-surface-muted hover:text-on-surface hover:border-outline"
              }`}
            >
              {active && <Check className="w-3.5 h-3.5" />}
              {item.label}
            </button>
          );
        })}

        {customItems.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onChange(value.filter((x) => x !== item))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-primary bg-primary-container/60 text-on-primary-container text-xs font-semibold transition-colors cursor-pointer"
            title="Klik untuk hapus"
          >
            <span>{item}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        ))}

        <button
          type="button"
          onClick={() => onChange([])}
          className={`px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
            value.length === 0
              ? "border-primary bg-primary-container/60 text-on-primary-container"
              : "border-outline-subtle text-on-surface-muted hover:text-on-surface hover:border-outline"
          }`}
        >
          Tidak Ada
        </button>
      </div>

      {/* Custom Free-Text Input */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
        <input
          type="text"
          maxLength={40}
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Lainnya? Ketik misal: Skoliosis, Asam Lambung..."
          className="min-w-0 flex-1 rounded-lg bg-surface-elevated/70 border border-outline-subtle px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={addCustom}
          disabled={!customInput.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-surface-elevated border border-outline-subtle hover:border-primary text-xs font-semibold text-on-surface-muted hover:text-primary disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah
        </button>
      </div>
    </div>
  );
}
