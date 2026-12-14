import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

function resolveRole(payload, data, userObj) {
    const raw =
        userObj?.role?.name ??
        userObj?.role ??
        data?.role ??
        data?.user_role ??
        payload?.role ??
        "";
    return String(raw).trim().toLowerCase();
}

export default function Login() {
    const navigate = useNavigate();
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
            const payload =
                res?.data && typeof res.data === "object" ? res.data : {};
            const data =
                payload.data && typeof payload.data === "object"
                    ? payload.data
                    : payload;

            const token =
                data.token ?? data.access_token ?? payload.token ?? "";
            const userObj =
                data.user && typeof data.user === "object"
                    ? data.user
                    : payload.user && typeof payload.user === "object"
                      ? payload.user
                      : null;
            const role = resolveRole(payload, data, userObj);

            if (!token) {
                throw new Error(
                    "Token autentikasi tidak ditemukan pada respons server.",
                );
            }

            localStorage.setItem("token", String(token));

            if (userObj) {
                localStorage.setItem(
                    "user",
                    JSON.stringify({
                        ...userObj,
                        role: userObj.role ?? role,
                    }),
                );
            }

            if (role) {
                localStorage.setItem("role", role);
            } else {
                localStorage.removeItem("role");
            }

            if (role === "panitia") {
                navigate("/panitia/pilih-event", { replace: true });
            } else {
                navigate("/dashboard", { replace: true });
            }
        } catch (err) {
            const serverMessage =
                err?.response?.data?.message ||
                err?.message ||
                "Login gagal. Periksa kembali email dan password.";
            setErrorMsg(String(serverMessage));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen w-full bg-linear-to-b from-blue-50 via-white to-slate-100 flex flex-col justify-between px-4 py-8 text-slate-900">
            <div className="max-w-md w-full mx-auto">
                <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 no-underline"
                >
                    &larr; Kembali ke Beranda
                </Link>
            </div>

            <div className="w-full max-w-md mx-auto my-auto bg-white p-8 rounded-3xl shadow-lg shadow-slate-200/70 border border-slate-200/90">
                <div className="mb-6 text-center">
                    <span className="inline-block px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
                        Tiket Event Kampus
                    </span>
                    <h1 className="text-2xl font-extrabold text-slate-900 mt-3">
                        Masuk ke Akun
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Akses dashboard peserta atau halaman scan panitia
                    </p>
                </div>

                {errorMsg && (
                    <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
                        {errorMsg}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Email Kampus
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="panitia@kampus.ac.id"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1">
                            Password
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Masukkan password"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white! font-semibold shadow-sm transition cursor-pointer"
                    >
                        {submitting ? "Memproses..." : "Login"}
                    </button>
                </form>

                <p className="text-center text-sm text-slate-600 mt-6">
                    Belum punya akun?{" "}
                    <Link
                        to="/register"
                        className="text-blue-600 font-semibold hover:underline"
                    >
                        Daftar di sini
                    </Link>
                </p>
            </div>

            <div className="h-4" />
        </div>
    );
}
