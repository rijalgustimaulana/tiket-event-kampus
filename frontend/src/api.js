import axios from "axios";

export class ValidationError extends Error {
  constructor(message, details) {
    super(message);
    this.name = "ValidationError";
    this.details = details;
  }
}

export class ConflictError extends Error {
  constructor(message, payload) {
    super(message);
    this.name = "ConflictError";
    this.payload = payload;
  }
}

export class AccessDeniedError extends Error {
  constructor(message) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export class UnauthorizedError extends Error {
  constructor(message) {
    super(message);
    this.name = "UnauthorizedError";
  }
}

const baseURL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

export const api = axios.create({
  baseURL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error?.response?.status;
    const data = error?.response?.data;

    // 422 Validation Error
    if (status === 422) {
      const details = data?.error?.details ?? data?.details ?? data?.errors ?? {};
      const message = data?.error?.message ?? data?.message ?? "Validasi gagal";
      return Promise.reject(new ValidationError(message, details));
    }

    // 409 Conflict (business rule: quota, limit 2 tickets, expired reservation, duplicate check-in)
    if (status === 409) {
      const message = data?.error?.message ?? data?.message ?? "Konflik aturan bisnis";
      return Promise.reject(new ConflictError(message, data));
    }

    // 403 Forbidden (role mismatch)
    if (status === 403) {
      const message = data?.error?.message ?? data?.message ?? "Akses ditolak: role tidak sesuai";
      return Promise.reject(new AccessDeniedError(message));
    }

    // 401 Unauthorized
    if (status === 401) {
      // Avoid infinite loop on refresh token or login endpoints
      if (originalRequest.url?.includes("/login") || originalRequest.url?.includes("/register") || originalRequest.url?.includes("/me")) {
        return Promise.reject(new UnauthorizedError("Sesi berakhir, silakan login kembali"));
      }

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          // Attempt to refresh via /me (if backend supports token refresh, adjust accordingly)
          const res = await api.get("/me");
          const payload = res.data || {};
          const userData = payload.data ?? payload;
          const newToken = userData.token ?? userData.access_token ?? null;

          if (newToken) {
            localStorage.setItem("token", newToken);
            api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            processQueue(null, newToken);
            return api(originalRequest);
          }
        } catch (refreshError) {
          processQueue(refreshError, null);
          // Clear auth and redirect will be handled by ProtectedRoute/AuthContext
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          localStorage.removeItem("role");
          sessionStorage.removeItem("panitia_selected_event");
          return Promise.reject(new UnauthorizedError("Sesi berakhir, silakan login kembali"));
        } finally {
          isRefreshing = false;
        }
      }

      // Queue the request until refresh completes
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      }).catch((err) => {
        return Promise.reject(err);
      });
    }

    return Promise.reject(error);
  }
);

export default api;