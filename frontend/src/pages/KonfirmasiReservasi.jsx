import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";

export default function KonfirmasiReservasi() {
  const location = useLocation();
  const navigate = useNavigate();

  const [reservasi] = useState(() => {
    const data = location.state?.reservation;

    if (data) return data;

    try {
      const saved = sessionStorage.getItem("campustix_reservation");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [sisaWaktu, setSisaWaktu] = useState(() => {
    if (!reservasi?.expiresAt) return 0;
    return Math.max(0, Math.ceil((reservasi.expiresAt - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!reservasi) {
      navigate("/acara", { replace: true });
      return;
    }

    const updateTimer = () => {
      const sisa = Math.max(
        0,
        Math.ceil((reservasi.expiresAt - Date.now()) / 1000)
      );

      setSisaWaktu(sisa);
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [reservasi, navigate]);

  if (!reservasi || !reservasi.event) return null;

  const { event, nama, email, telepon } = reservasi;
  const jumlah = Number(reservasi.jumlah) || 1;
  const total = Number(reservasi.total) || 0;

  const formatRupiah = (angka) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(angka);

  const menit = Math.floor(sisaWaktu / 60);
  const detik = sisaWaktu % 60;

  function handleKonfirmasi() {
    alert(
      "Reservasi berhasil dikonfirmasi! Tahap E-Ticket akan segera dibuat."
    );
  }

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/acara"
              className="text-sm font-semibold text-slate-600 hover:text-blue-700"
            >
              Kembali ke Acara
            </Link>
            <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-9">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-3xl">
              🎟️
            </div>

            <h1 className="mt-5 text-2xl font-extrabold sm:text-3xl">
              Konfirmasi Reservasi
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Periksa kembali data dan pesanan tiket kamu.
            </p>
          </div>

          {/* COUNTDOWN */}
          <div className="mt-8 rounded-2xl bg-blue-50 p-5 text-center">
            <p className="text-sm font-semibold text-slate-600">
              Selesaikan reservasi sebelum waktu habis
            </p>

            <p className="mt-2 text-4xl font-extrabold tabular-nums text-[#1F52C7]">
              {String(menit).padStart(2, "0")}:
              {String(detik).padStart(2, "0")}
            </p>

            {sisaWaktu === 0 && (
              <p className="mt-2 text-sm font-bold text-red-600">
                Waktu reservasi telah habis.
              </p>
            )}
          </div>

          {/* DETAIL ACARA */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold">Detail Acara</h2>

            <div className="mt-4 rounded-2xl border border-slate-200 p-5">
              <div
                className={`flex h-32 items-center justify-center rounded-xl bg-gradient-to-br ${event.warna || "from-blue-600 to-indigo-700"}`}
              >
                <span className="text-5xl">{event.icon || "🎟️"}</span>
              </div>

              <h3 className="mt-4 text-lg font-extrabold">{event.nama}</h3>

              <p className="mt-2 text-sm text-slate-500">📅 {event.tanggal}</p>

              <p className="mt-2 text-sm text-slate-500">📍 {event.lokasi}</p>
            </div>
          </div>

          {/* DATA PEMESAN */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold">Data Pemesan</h2>

            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 p-5 text-sm">
              <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                <span className="text-slate-500">Nama Lengkap</span>
                <span className="font-bold">{nama || "-"}</span>
              </div>

              <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-bold">{email || "-"}</span>
              </div>

              <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                <span className="text-slate-500">Nomor HP</span>
                <span className="font-bold">{telepon || "-"}</span>
              </div>
            </div>
          </div>

          {/* RINCIAN TIKET */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold">Rincian Pesanan</h2>

            <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 p-5">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Harga Tiket</span>
                <span className="font-semibold">
                  {total === 0 ? "Gratis" : formatRupiah(total / jumlah)}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Jumlah Tiket Dipesan</span>
                <span className="font-bold text-[#1F52C7]">
                  {jumlah} Tiket
                </span>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="flex justify-between gap-3">
                  <span className="font-extrabold">Total Pembayaran</span>

                  <span className="text-lg font-extrabold text-[#1F52C7]">
                    {total === 0 ? "Gratis" : formatRupiah(total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="mt-6 rounded-2xl bg-yellow-50 p-5">
            <p className="font-bold text-yellow-800">
              Status: Menunggu Konfirmasi
            </p>

            <p className="mt-2 text-sm text-yellow-700">
              Silakan periksa kembali data reservasi kamu. Proses pembayaran dan
              penerbitan E-Ticket belum terhubung pada tahap ini.
            </p>
          </div>

          {/* BUTTON */}
          <button
            type="button"
            disabled={sisaWaktu === 0}
            onClick={handleKonfirmasi}
            className="mt-8 w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-gray-400 cursor-pointer"
          >
            Konfirmasi Reservasi
          </button>

          <Link
            to="/acara"
            className="mt-4 block text-center text-sm font-semibold text-slate-500 hover:text-blue-700"
          >
            Kembali ke daftar acara
          </Link>
        </div>
      </main>

      <footer className="mt-10 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}