import { Link } from "react-router-dom";

export default function AccessDenied({ message = "Anda tidak memiliki akses ke halaman ini." }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-md border border-slate-200 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-3xl">
          🚫
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">Akses Ditolak</h1>
        <p className="mt-2 text-sm text-slate-500">{message}</p>
        <p className="mt-1 text-xs text-slate-400">
          Role Anda tidak memiliki izin untuk mengakses fitur ini.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Link
            to="/"
            className="rounded-xl bg-[#1F52C7] px-6 py-3 font-bold text-white transition hover:bg-blue-800"
          >
            Kembali ke Beranda
          </Link>
          <Link
            to="/acara"
            className="rounded-xl border border-slate-200 bg-white px-6 py-3 font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Jelajahi Acara
          </Link>
        </div>
      </div>
    </div>
  );
}