import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const fromPath = typeof from?.pathname === "string" ? from.pathname : "";

  const isSafeRedirect =
    fromPath.startsWith("/") &&
    !fromPath.startsWith("//") &&
    fromPath !== "/login" &&
    fromPath !== "/register";

  const redirectNotice = !isSafeRedirect
    ? ""
    : fromPath.startsWith("/panitia")
      ? "Silakan masuk dengan akun panitia untuk mengakses fitur check-in."
      : fromPath.startsWith("/reservasi")
        ? "Silakan masuk terlebih dahulu untuk melanjutkan reservasi tiket."
        : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await api.post("/login", { email, password });
      const payload = res.data || {};
      const data =
        payload.data && typeof payload.data === "object"
          ? payload.data
          : payload;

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

      if (userObj && typeof userObj === "object") {
        localStorage.setItem(
          "user",
          JSON.stringify({
            ...userObj,
            role: userObj.role ?? role,
          })
        );
      } else {
        localStorage.removeItem("user");
      }

      if (role) {
        localStorage.setItem("role", String(role));
      } else {
        localStorage.removeItem("role");
      }

      const normalizedRole = String(role || "").trim().toLowerCase();
      if (normalizedRole === "panitia") {
        if (isSafeRedirect && fromPath.startsWith("/panitia")) {
          navigate(fromPath + (from.search || ""), {
            replace: true,
            state: from.state,
          });
        } else {
          navigate("/panitia/pilih-event", { replace: true });
        }
        return;
      }

      if (isSafeRedirect && !fromPath.startsWith("/panitia")) {
        navigate(fromPath + (from.search || ""), {
          replace: true,
          state: from.state,
        });
        return;
      }

      navigate("/acara", { replace: true });
    } catch (err) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Login gagal. Periksa kembali email dan password.";
      setErrorMsg(serverMessage);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-md border border-slate-200">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Tiket Event Kampus
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Masuk ke Akun
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Akses reservasi peserta atau halaman scan panitia
          </p>
        </div>

        {redirectNotice && (
          <div className="mb-4 rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-sm text-blue-700">
            {redirectNotice}
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email Kampus
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="panitia@kampus.ac.id"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold transition cursor-pointer"
          >
            {submitting ? "Memproses..." : "Login"}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-5">
          Belum punya akun?{" "}
          <Link
            to="/register"
            state={location.state}
            className="text-blue-600 font-medium hover:underline"
          >
            Daftar di sini
          </Link>
        </p>
      </div>
    </div>
  );
}