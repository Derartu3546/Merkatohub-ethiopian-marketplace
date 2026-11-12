import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { Spinner } from "../ui/Feedback.jsx";

export default function ProtectedRoute({ roles }) {
  const { user, ready } = useAuth();
  const { pathname } = useLocation();

  if (!ready) {
    return <div className="grid min-h-[50vh] place-items-center text-emerald-600"><Spinner className="h-8 w-8" /></div>;
  }
  if (!user) return <Navigate to="/login" state={{ from: pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}