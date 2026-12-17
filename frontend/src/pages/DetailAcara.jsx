import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";
import {
  formatCountdown,
  getEventTicketStats,
  getRemainingSeconds,
  getStoredRole,
  getUserCollectionSummary,
} from "../utils/reservationStorage";

export default function DetailAcara() {
  const { id } = useParams();
  const location = useLocation();
  const event = location.state?.event;

  const [now, setNow] = useState(() => Date.now());
  const isLoggedIn = Boolean(localStorage.getItem("token"));
  const isPanitia = isLoggedIn && getStoredRole() === "panitia";

  useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  if (!event || String(event.id) !== id) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">🔍</div>
        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Detail acara tidak ditemukan
        </h1>
        <p className="mt-2 text-slate-500">
          Silakan pilih acara kembali dari halaman Jelajahi Acara.
        </p>
        <Link
          to="/acara"
          className="mt-6 rounded-xl bg-[#1F52C7] px-6 py-3 font-bold text-white hover:bg-blue-800"
        >
          Kembali ke Daftar Acara
        </Link>
      </div>
    );
  }

  const stats = isLoggedIn ? getEventTicketStats(event.id, now) : null;
  const summary = isLoggedIn ? getUserCollectionSummary(now) : null;
  const activeRes = stats?.activeReservation || null;
  const remSeconds = activeRes
    ? getRemainingSeconds(activeRes.expiresAt, now)
    : 0;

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
              Acara
            </Link>

            {isLoggedIn && (
              <Link
                to="/tiket-saya"
                className="text-sm font-bold text-[#1F52C7] hover:underline"
              >
                Tiket Saya
                {summary?.totalBadge > 0 ? ` (${summary.totalBadge})` : ""}
              </Link>
            )}

            {isPanitia ? (
              <>
                <Link
                  to="/panitia/pilih-event"
                  className="hidden rounded-xl bg-[#1F52C7] px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-800 sm:block"
                >
                  Panel Panitia
                </Link>
                <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
              </>
            ) : isLoggedIn ? (
              <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-[#1F52C7] px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Masuk
              </Link>
            )}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <Link
          to="/acara"
          className="text-sm font-semibold text-[#1F52C7] hover:underline"
        >
          ← Kembali ke daftar acara
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <section className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <div
              className={`flex h-64 items-center justify-center bg-gradient-to-br ${event.warna}`}
            >
              <span className="text-8xl">{event.icon}</span>
            </div>

            <div className="p-7 sm:p-9">
              <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-[#1F52C7]">
                {event.kategori}
              </span>

              <h1 className="mt-5 text-3xl font-extrabold sm:text-4xl">
                {event.nama}
              </h1>

              <p className="mt-5 leading-8 text-slate-600">
                Ikuti {event.nama} dan dapatkan pengalaman menarik bersama
                komunitas kampus. Acara ini menjadi kesempatan untuk menambah
                wawasan, bertemu orang baru, dan mengembangkan pengalamanmu.
              </p>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <h2 className="text-lg font-extrabold">Informasi Acara</h2>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      TANGGAL
                    </p>
                    <p className="mt-2 font-bold">📅 {event.tanggal}</p>
                  </div>

                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      LOKASI
                    </p>
                    <p className="mt-2 font-bold">📍 {event.lokasi}</p>
                  </div>

                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      KATEGORI
                    </p>
                    <p className="mt-2 font-bold">{event.kategori}</p>
                  </div>

                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      HARGA TIKET
                    </p>
                    <p className="mt-2 font-bold text-[#1F52C7]">
                      {event.harga}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <aside className="h-fit space-y-5">
            <div className="rounded-3xl bg-white p-7 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">
                Harga tiket
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-[#1F52C7]">
                {event.harga}
              </h2>

              <div className="my-6 border-t border-slate-100" />

              <h3 className="font-extrabold">Ringkasan Acara</h3>

              <div className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Nama acara</span>
                  <span className="text-right font-semibold">{event.nama}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Tanggal</span>
                  <span className="text-right font-semibold">
                    {event.tanggal}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Lokasi</span>
                  <span className="text-right font-semibold">
                    {event.lokasi}
                  </span>
                </div>
              </div>

              {/* Jika punya reservasi aktif -> langsung lanjutkan checkout dengan timer asli */}
              {activeRes ? (
                <div className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-bold text-amber-800">
                    Reservasi Aktif ({activeRes.jumlah} tiket)
                  </p>
                  <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-amber-700">
                    {formatCountdown(remSeconds)}
                  </p>
                  <Link
                    to={`/reservasi/checkout/${activeRes.id}`}
                    className="mt-4 block w-full rounded-xl bg-[#1F52C7] px-5 py-3.5 text-center text-sm font-bold text-white transition hover:bg-blue-800"
                  >
                    Lanjutkan Checkout
                  </Link>
                </div>
              ) : isLoggedIn && stats?.remainingQuota === 0 ? (
                <div className="mt-7 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                  <p className="text-sm font-bold text-emerald-800">
                    Batas 2 tiket tercapai untuk acara ini
                  </p>
                  <Link
                    to="/tiket-saya"
                    className="mt-3 block w-full rounded-xl bg-emerald-600 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    Lihat E-Ticket Saya
                  </Link>
                </div>
              ) : (
                <>
                  <Link
                    to={`/reservasi/${event.id}`}
                    state={{ event }}
                    className="mt-8 block w-full rounded-xl bg-[#1F52C7] px-5 py-4 text-center font-bold text-white transition hover:bg-blue-800"
                  >
                    Pesan Tiket Sekarang
                  </Link>
                  {isLoggedIn && stats?.confirmedCount > 0 && (
                    <p className="mt-3 text-center text-xs font-semibold text-[#1F52C7]">
                      Kamu sudah punya {stats.confirmedCount} tiket — tersisa{" "}
                      {stats.remainingQuota} slot lagi.
                    </p>
                  )}
                </>
              )}

              <p className="mt-4 text-center text-xs leading-5 text-slate-400">
                {isLoggedIn
                  ? "Pastikan informasi acara sudah sesuai sebelum melakukan reservasi."
                  : "Anda akan diminta masuk terlebih dahulu sebelum melanjutkan reservasi."}
              </p>
            </div>

            {/* Pintasan E-Ticket jika sudah punya tiket event ini */}
            {isLoggedIn && stats?.confirmedCount > 0 && (
              <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm">
                <p className="text-sm font-extrabold text-emerald-700">
                  E-Ticket Kamu ({stats.confirmedCount} tiket)
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  QR Code untuk acara ini sudah tersedia di koleksi tiketmu.
                </p>
                <Link
                  to="/tiket-saya"
                  className="mt-3 inline-block text-sm font-bold text-[#1F52C7] hover:underline"
                >
                  Buka E-Ticket →
                </Link>
              </div>
            )}
          </aside>
        </div>
      </main>

      <footer className="mt-12 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}