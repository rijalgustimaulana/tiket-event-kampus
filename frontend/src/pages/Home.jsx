import { Link } from "react-router-dom";

export default function Home() {
  const token = localStorage.getItem("token");
  const rawRole = localStorage.getItem("role") || "";
  const isPanitia = token && rawRole.trim().toLowerCase() === "panitia";

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-blue-50 via-white to-slate-100 flex flex-col justify-between px-4 py-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <span className="text-sm font-bold tracking-wide text-blue-700 uppercase">
          Tiket Event Kampus
        </span>

        <div className="flex items-center gap-3">
          {isPanitia ? (
            <Link
              to="/panitia/pilih-event"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
            >
              Panel Panitia
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              Login
            </Link>
          )}
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto text-center my-auto py-12">
        <span className="inline-block px-3.5 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold mb-4">
          Portal Event & Verifikasi Tiket QR
        </span>

        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
          Kelola & Validasi Tiket Event Kampus Lebih Cepat
        </h1>

        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
          Masuk sebagai peserta untuk mengakses event dan tiketmu, atau masuk sebagai panitia untuk memilih event aktif dan memindai QR tiket di pintu masuk.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/login"
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-sm transition"
          >
            Masuk ke Akun
          </Link>

          <Link
            to="/register"
            className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold border border-slate-300 transition"
          >
            Daftar Akun
          </Link>

          <Link
            to="/panitia/pilih-event"
            className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold transition"
          >
            Mulai Scan Panitia
          </Link>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-slate-500">
        Sistem Tiket Event Kampus • Modul Frontend & Scanner Panitia
      </footer>
    </div>
  );
}