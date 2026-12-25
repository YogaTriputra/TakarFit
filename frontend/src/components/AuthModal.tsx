import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { useAuthStore } from "../stores/useAuthStore";

interface AuthModalProps {
  open: boolean;
  initialMode: "claim" | "login";
  onClose: () => void;
}

export function AuthModal({ open, initialMode, onClose }: AuthModalProps) {
  if (!open) return null;
  return (
    <AuthModalContent
      key={initialMode}
      initialMode={initialMode}
      onClose={onClose}
    />
  );
}

function AuthModalContent({
  initialMode,
  onClose,
}: Omit<AuthModalProps, "open">) {
  const navigate = useNavigate();
  const { claimAccount, login } = useAuthStore();

  const [mode, setMode] = useState<"claim" | "login">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "claim") {
        await claimAccount({
          email,
          password,
          name: name.trim() || undefined,
        });
        onClose();
      } else {
        const hasAssessment = await login({ email, password });
        onClose();
        navigate(hasAssessment ? "/dashboard" : "/assessment");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan autentikasi.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-surface-card border border-outline-subtle p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-headline text-xl font-bold text-on-surface">
              {mode === "claim" ? "Simpan Progresmu" : "Masuk ke Akun"}
            </h2>
            <p className="text-xs text-on-surface-muted mt-1">
              {mode === "claim"
                ? "Ubah sesi tamu menjadi akun permanen tanpa kehilangan data."
                : "Lanjutkan tracking kalori dan jadwal latihanmu."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-elevated/70">
          <button
            type="button"
            onClick={() => {
              setMode("claim");
              setError(null);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === "claim"
                ? "bg-primary-container text-primary-soft"
                : "text-on-surface-muted hover:text-on-surface"
            }`}
          >
            Simpan Akun Baru
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-primary-container text-primary-soft"
                : "text-on-surface-muted hover:text-on-surface"
            }`}
          >
            Sudah Punya Akun
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-error-container/50 border border-error/40 text-xs text-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === "claim" && (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface-muted">
                Nama Panggilan (Opsional)
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Yoga"
                className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface-muted">
              Password (minimal 6 karakter)
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg bg-surface-elevated border border-outline-subtle px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-full bg-primary-soft text-on-primary text-sm font-semibold hover:bg-primary disabled:opacity-60 transition-colors cursor-pointer mt-1"
          >
            {loading
              ? "Memproses..."
              : mode === "claim"
                ? "Simpan & Amankan Progres"
                : "Masuk"}
          </button>
        </form>
      </div>
    </div>
  );
}
