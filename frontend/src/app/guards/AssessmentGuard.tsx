import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../../stores/useAuthStore";

export function AssessmentGuard() {
  const hasCompletedAssessment = useAuthStore((s) => s.hasCompletedAssessment);
  if (!hasCompletedAssessment) {
    return <Navigate to="/assessment" replace />;
  }
  return <Outlet />;
}
