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
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/workouts", label: "Jadwal Olahraga", icon: Dumbbell },
    { to: "/scanner", label: "Scan Makanan", icon: Camera },
    { to: "/coach", label: "Coach Takar AI", icon: Bot },
    { to: "/profile", label: "Profil Tubuh", icon: UserCheck },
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
        <div className="min-h-screen md:h-screen md:overflow-hidden flex bg-surface text-on-surface">
            {/* Sidebar Rail */}
            <aside className="w-64 shrink-0 border-r border-outline-subtle bg-surface-card/60 p-4 flex flex-col justify-between">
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
                                    `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${isActive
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
                            Daftar agar progres & log harianmu tersimpan permanen.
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
            <main className="flex-1 min-w-0 p-6 lg:p-8 overflow-y-auto">
                <Outlet />
            </main>

            <AuthModal
                open={authModalOpen}
                initialMode="claim"
                onClose={() => setAuthModalOpen(false)}
            />
        </div>
    );
}
