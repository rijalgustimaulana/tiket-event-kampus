import { Navigate, useLocation } from "react-router-dom";
import AccessDenied from "../components/AccessDenied";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getNormalizedRole(user) {
  const raw =
    user?.role?.name ??
    user?.role ??
    localStorage.getItem("role") ??
    "";
  return String(raw).trim().toLowerCase();
}

export default function ProtectedRoute({
  user: userProp,
  allowedRole = null,
  children,
}) {
  const location = useLocation();
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const user = userProp ?? getStoredUser();
  const role = getNormalizedRole(user);

  if (allowedRole) {
    const expectedRole = String(allowedRole).trim().toLowerCase();
    if (role !== expectedRole) {
      return <AccessDenied message="Halaman ini hanya dapat diakses oleh panitia." />;
    }
  }

  return children;
}