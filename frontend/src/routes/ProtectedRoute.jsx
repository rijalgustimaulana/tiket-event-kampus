import { Navigate } from "react-router-dom";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ProtectedRoute({
  user: userProp,
  allowedRole = "panitia",
  unauthorizedTo = "/",
  children,
}) {
  const token = localStorage.getItem("token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const user = userProp ?? getStoredUser();
  const role = user?.role ?? localStorage.getItem("role");

  if (allowedRole && role !== allowedRole) {
    return <Navigate to={unauthorizedTo} replace />;
  }

  return children;
}