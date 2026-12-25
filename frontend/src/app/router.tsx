import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../stores/useAuthStore";
import { AppLayout } from "./layouts/AppLayout";
import { LandingPage } from "../features/landing/LandingPage";
import { AssessmentPage } from "../features/assesment/AssessmentPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";

function AssessmentGuard() {
    const hasCompletedAssessment = useAuthStore((s) => s.hasCompletedAssessment);
    if (!hasCompletedAssessment) {
        return <Navigate to="/assessment" replace />;
    }
    return <Outlet />;
}

// Placeholder sementara sebelum halaman dari Stitch dipindahkan
function Placeholder({ title }: { title: string }) {
    return (
        <div className="p-6 rounded-lg bg-surface-card border border-outline-subtle">
            <h1 className="font-display text-2xl font-bold text-primary">{title}</h1>
            <p className="text-sm text-on-surface-muted mt-2">
                Halaman ini siap diisi komponen Stitch.
            </p>
        </div>
    );
}

export const router = createBrowserRouter([
    {
        path: "/",
        element: <LandingPage />,
    },
    {
        path: "/assessment",
        element: <AssessmentPage />,
    },
    {
        element: <AssessmentGuard />,
        children: [
            {
                element: <AppLayout />,
                children: [
                    {
                        path: "/dashboard",
                        element: <DashboardPage />,
                    },
                    {
                        path: "/workouts",
                        element: <Placeholder title="Perencana Olahraga (Layar 3)" />,
                    },
                    {
                        path: "/scanner",
                        element: <Placeholder title="Scanner Makanan AI (Layar 4)" />,
                    },
                    {
                        path: "/coach",
                        element: <Placeholder title="Coach Takar AI (Layar 5)" />,
                    },
                    { path: "/profile", element: <Placeholder title="Profil Tubuh" /> },
                ],
            },
        ],
    },
]);
