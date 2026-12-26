import { createBrowserRouter } from "react-router-dom";
import { AssessmentGuard } from "./guards/AssessmentGuard";
import { AppLayout } from "./layouts/AppLayout";
import { LandingPage } from "../features/landing/LandingPage";
import { AssessmentPage } from "../features/assesment/AssessmentPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { WorkoutsPage } from "../features/workouts/WorkoutsPage";
import { ScannerPage } from "../features/scanner/ScannerPage";
import { CoachPage } from "../features/coach/CoachPage";
import { ProfilePage } from "../features/profile/ProfilePage";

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
            element: <WorkoutsPage />,
          },
          {
            path: "/scanner",
            element: <ScannerPage />,
          },
          {
            path: "/coach",
            element: <CoachPage />,
          },
          {
            path: "/profile",
            element: <ProfilePage />,
          },
        ],
      },
    ],
  },
]);
