import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Dumbbell,
  Camera,
  Bot,
  UserCheck,
  Sparkles,
  LogOut,
} from "lucide-react";
import { AuthModal } from "../../components/AuthModal";
import { useAuthStore } from "../../stores/useAuthStore";

const navItems = [
  { to: "/dashboard", label: "Dashboard", shortLabel: "Beranda", icon: LayoutDashboard },
  { to: "/workouts", label: "Jadwal Olahraga", shortLabel: "Olahraga", icon: Dumbbell },
  { to: "/scanner", label: "Scan Makanan", shortLabel: "Scan", icon: Camera },
  { to: "/coach", label: "Coach Takar AI", shortLabel: "Coach", icon: Bot },
  { to: "/profile", label: "Profil Tubuh", shortLabel: "Profil", icon: UserCheck },
];

export function AppLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden flex flex-col md:flex-row bg-surface text-on-surface">
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 px-4 h-14 border-b border-outline-subtle bg-surface-card/90 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="font-display text-base font-bold tracking-tight">
            Takar<span className="text-primary">Fit</span>
          </span>
        </div>

        {user?.isGuest ? (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-3 py-1.5 rounded-full bg-primary-soft text-on-primary text-xs font-semibold hover:bg-primary transition-colors cursor-pointer"
          >
            Simpan Progres
          </button>
        ) : user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-outline-subtle text-xs text-on-surface-muted hover:text-error cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        ) : null}
      </header>

      {/* Desktop Sidebar Rail */}
      <aside className="hidden md:flex w-64 shrink-0 border-r border-outline-subtle bg-surface-card/60 p-4 flex-col justify-between">
        <div>
          <div className="px-3 py-2 mb-6 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-display text-lg font-bold tracking-tight">
              Takar<span className="text-primary">Fit</span>
            </span>
          </div>

          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary-container text-primary border border-primary/20"
                      : "text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated/60"
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Banner Guest Mode / Akun Terdaftar */}
        {user?.isGuest ? (
          <div className="p-3.5 rounded-lg bg-surface-elevated/80 border border-outline-subtle space-y-2.5">
            <p className="text-xs text-on-surface-muted leading-relaxed">
              <span className="text-primary font-semibold block mb-0.5">
                Mode Tamu Aktif
              </span>
              Daftar agar progres &amp; log harianmu tersimpan permanen.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="w-full py-2 px-3 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-soft transition-colors cursor-pointer"
            >
              Simpan Progres
            </button>
          </div>
        ) : user ? (
          <div className="p-3.5 rounded-lg bg-surface-elevated/60 border border-outline-subtle flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-on-surface truncate">
                {user.name ?? "Pengguna"}
              </p>
              <p className="text-[11px] text-on-surface-muted truncate">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded-md text-on-surface-muted hover:text-error hover:bg-surface-elevated transition-colors cursor-pointer shrink-0"
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : null}
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 overflow-y-auto">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-outline-subtle bg-surface-card/95 backdrop-blur-md grid grid-cols-5 px-1.5 py-1.5"
      >
        {navItems.map(({ to, shortLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                isActive ? "text-primary bg-primary-container/50" : "text-on-surface-muted"
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{shortLabel}</span>
          </NavLink>
        ))}
      </nav>

      <AuthModal
        open={authModalOpen}
        initialMode="claim"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
