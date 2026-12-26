import { AlertTriangle, Loader2, Sparkles } from "lucide-react";

export type AvatarExpression =
  | "idle"
  | "speaking"
  | "thinking"
  | "encouraging"
  | "caution";

interface CoachAvatarProps {
  expression: AvatarExpression;
  title?: string;
  message: string;
}

const EXPRESSION_STYLES: Record<
  AvatarExpression,
  {
    container: string;
    ring: string;
    badgeLabel: string;
    badgeClass: string;
  }
> = {
  idle: {
    container: "bg-surface-card/70 border-outline-subtle",
    ring: "bg-primary-container border-primary/40 text-primary",
    badgeLabel: "Siap",
    badgeClass: "text-on-surface-muted",
  },
  speaking: {
    container: "bg-surface-card/85 border-primary/30",
    ring: "bg-primary-container border-primary text-primary shadow-[0_0_20px_-6px_rgba(56,189,248,0.45)]",
    badgeLabel: "Memandu",
    badgeClass: "text-primary-soft",
  },
  thinking: {
    container: "bg-surface-card/85 border-primary/40",
    ring: "bg-primary-container border-primary text-primary",
    badgeLabel: "Menghitung...",
    badgeClass: "text-primary",
  },
  encouraging: {
    container: "bg-success-container/20 border-success/40",
    ring: "bg-success-container border-success/60 text-success",
    badgeLabel: "Target Aman",
    badgeClass: "text-success",
  },
  caution: {
    container: "bg-warning-container/30 border-warning/40",
    ring: "bg-warning-container border-warning/60 text-warning",
    badgeLabel: "Perhatian",
    badgeClass: "text-warning",
  },
};

export function CoachAvatar({
  expression,
  title = "Coach Takar",
  message,
}: CoachAvatarProps) {
  const style = EXPRESSION_STYLES[expression];

  return (
    <div
      className={`flex items-start gap-3.5 p-4 rounded-xl border transition-colors ${style.container}`}
    >
      <div
        className={`relative w-11 h-11 rounded-full border flex items-center justify-center shrink-0 font-display text-sm font-bold transition-all ${style.ring}`}
      >
        {expression === "thinking" ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : expression === "caution" ? (
          <AlertTriangle className="w-5 h-5" />
        ) : expression === "encouraging" ? (
          <Sparkles className="w-5 h-5" />
        ) : (
          "CT"
        )}
        {expression === "speaking" && (
          <span
            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-primary border-2 border-surface"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex flex-col gap-1 text-xs leading-relaxed min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-on-surface">{title}</span>
          <span className={`font-mono text-[10px] font-semibold ${style.badgeClass}`}>
            • {style.badgeLabel}
          </span>
        </div>
        <p className="text-on-surface-muted">{message}</p>
      </div>
    </div>
  );
}
