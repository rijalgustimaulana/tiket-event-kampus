import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { api } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [role, setRole] = useState(() => localStorage.getItem("role") || "");
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  const clearAuth = useCallback(() => {
    setUser(null);
    setToken(null);
    setRole("");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    sessionStorage.removeItem("panitia_selected_event");
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/login", { email, password });
    const payload = res.data || {};
    const data = payload.data && typeof payload.data === "object" ? payload.data : payload;

    const token = data.token ?? data.access_token ?? payload.token ?? "";
    const userObj = data.user ?? payload.user ?? null;
    const role =
      userObj?.role?.name ??
      userObj?.role ??
      data.role ??
      data.user_role ??
      payload.role ??
      "";

    if (!token) {
      throw new Error("Token autentikasi tidak ditemukan pada respons server.");
    }

    localStorage.setItem("token", token);
    setToken(token);

    if (userObj && typeof userObj === "object") {
      const userWithRole = { ...userObj, role: userObj.role ?? role };
      localStorage.setItem("user", JSON.stringify(userWithRole));
      setUser(userWithRole);
    } else {
      localStorage.removeItem("user");
      setUser(null);
    }

    if (role) {
      localStorage.setItem("role", String(role));
      setRole(String(role));
    } else {
      localStorage.removeItem("role");
      setRole("");
    }

    return { token, user: userObj, role };
  }, []);

  const logout = useCallback(async () => {
    const currentToken = localStorage.getItem("token");
    try {
      if (currentToken) {
        await api.post("/logout", {});
      }
    } catch {
      // Tetap lanjut bersihkan sesi lokal
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const refreshMe = useCallback(async () => {
    const currentToken = localStorage.getItem("token");
    if (!currentToken) {
      clearAuth();
      return null;
    }
    try {
      const res = await api.get("/me");
      const payload = res.data || {};
      const data = payload.data ?? payload;
      const userObj = data.user ?? data;
      const role =
        userObj?.role?.name ??
        userObj?.role ??
        data.role ??
        "";

      if (userObj && typeof userObj === "object") {
        const userWithRole = { ...userObj, role: userObj.role ?? role };
        localStorage.setItem("user", JSON.stringify(userWithRole));
        setUser(userWithRole);
      }
      if (role) {
        localStorage.setItem("role", String(role));
        setRole(String(role));
      }
      return userObj;
    } catch (err) {
      if (err?.response?.status === 401) {
        clearAuth();
      }
      throw err;
    }
  }, [clearAuth]);

  // Initialize auth on mount
  useEffect(() => {
    let mounted = true;
    async function init() {
      const storedToken = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");
      const storedRole = localStorage.getItem("role");

      if (storedToken) {
        setToken(storedToken);
        try {
          if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
          if (storedRole) {
            setRole(storedRole);
          }
          // Optional: validate token with /me
          // await refreshMe();
        } catch {
          clearAuth();
        }
      }
      if (mounted) setLoading(false);
    }
    init();
    return () => { mounted = false; };
  }, [clearAuth, refreshMe]);

  const value = {
    user,
    token,
    role,
    loading,
    accessDenied,
    setAccessDenied,
    login,
    logout,
    refreshMe,
    isAuthenticated: Boolean(token),
    isPanitia: String(role).trim().toLowerCase() === "panitia",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}