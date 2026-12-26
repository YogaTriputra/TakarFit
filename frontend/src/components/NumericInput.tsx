import { useState, type KeyboardEvent } from "react";

interface NumericInputProps {
  value: number;
  onChangeValue: (next: number) => void;
  allowDecimal?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
  disabled?: boolean;
}

/**
 * Controlled numeric input designed for mobile & desktop keyboards:
 * keeps empty string while cleared instead of snapping to "0", strips
 * redundant leading zeros (e.g. "025" -> "25"), and accepts "." or ","
 * when decimals are enabled.
 */
export function NumericInput({
  value,
  onChangeValue,
  allowDecimal = false,
  placeholder,
  className,
  "aria-label": ariaLabel,
  disabled,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const sanitize = (raw: string): string => {
    if (!allowDecimal) {
      return raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    }
    const normalized = raw.replace(/,/g, ".").replace(/[^0-9.]/g, "");
    const dotIdx = normalized.indexOf(".");
    const singleDot =
      dotIdx === -1
        ? normalized
        : normalized.slice(0, dotIdx + 1) +
          normalized.slice(dotIdx + 1).replace(/\./g, "");
    return singleDot.replace(/^0+(?=\d)/, "");
  };

  const handleChange = (raw: string) => {
    const cleaned = sanitize(raw);
    setDraft(cleaned);

    if (cleaned === "" || cleaned === ".") {
      onChangeValue(Number.NaN);
      return;
    }

    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      onChangeValue(parsed);
    }
  };

  const handleBlur = () => {
    setDraft(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setDraft(null);
    }
  };

  const displayValue =
    draft !== null ? draft : Number.isFinite(value) ? String(value) : "";

  return (
    <input
      type="text"
      inputMode={allowDecimal ? "decimal" : "numeric"}
      disabled={disabled}
      value={displayValue}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={className}
    />
  );
}
