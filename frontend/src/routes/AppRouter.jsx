import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import App from "../App";
import AdminSetupPage from "../pages/auth/AdminSetupPage";
import AdminPage from "../pages/AdminPage";
import PhysioPage from "../pages/PhysioPage";
import AuthPage from "../pages/auth/AuthPage";
import RoleSelectionPage from "../pages/auth/RoleSelectionPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "../pages/auth/ResetPasswordPage";
import LandingPage from "../pages/public/LandingPage";
import { useAuth, dashboardPathForRole } from "../context/AuthContext";

// Protected route: must be logged in, and role (from backend) must match.
// Directly opening /dashboard/admin without an admin login no longer works.
function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading SmartFlex…</div>;
  if (!user) return <Navigate to="/select-role" replace />;
  if (role && user.role !== role) return <Navigate to={dashboardPathForRole(user.role)} replace />;
  return children;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/admin-setup" element={<AdminSetupPage />} />
        <Route path="/select-role" element={<RoleSelectionPage />} />
        <Route path="/login/:role" element={<AuthPage />} />
        <Route path="/signup/:role" element={<AuthPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard/user" element={<ProtectedRoute role="patient"><App /></ProtectedRoute>} />
        <Route path="/dashboard/physiotherapist" element={<ProtectedRoute role="physiotherapist"><PhysioPage /></ProtectedRoute>} />
        <Route path="/dashboard/admin" element={<ProtectedRoute role="admin"><AdminPage /></ProtectedRoute>} />
        <Route path="/dashboard-preview" element={<Navigate to="/select-role" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
