import { Navigate, useLocation } from "react-router-dom";

function getStoredUser() {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function normalizeRole(value) {
    if (!value) return "";
    if (typeof value === "object") {
        return String(value.name ?? value.role ?? "")
            .trim()
            .toLowerCase();
    }
    return String(value).trim().toLowerCase();
}

export default function ProtectedRoute({
    user: userProp,
    allowedRole = null,
    unauthorizedTo = "/dashboard",
    children,
}) {
    const location = useLocation();
    const token = localStorage.getItem("token");

    if (!token) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const user = userProp ?? getStoredUser();
    const currentRole = normalizeRole(
        user?.role ?? localStorage.getItem("role"),
    );
    const expectedRole = normalizeRole(allowedRole);

    if (expectedRole && currentRole !== expectedRole) {
        return <Navigate to={unauthorizedTo} replace />;
    }

    return children;
}
