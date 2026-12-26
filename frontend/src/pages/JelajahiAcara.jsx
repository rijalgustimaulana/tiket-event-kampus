import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";
import {
  formatCountdown,
  formatRupiah,
  getRemainingSeconds,
  getStoredRole,
  getUserCollectionSummary,
} from "../utils/reservationStorage";

const API_URL = "http://127.0.0.1:8000/api/v1";

const tampilanKategori = {
  Seminar: {
    warna: "from-blue-600 to-indigo-700",
    icon: "🎓",
  },
  Konser: {
    warna: "from-purple-600 to-pink-600",
    icon: "🎵",
  },
  Musik: {
    warna: "from-purple-600 to-pink-600",
    icon: "🎵",
  },
  Lokakarya: {
    warna: "from-cyan-600 to-blue-700",
    icon: "🎨",
  },
  Olahraga: {
    warna: "from-orange-500 to-red-600",
    icon: "⚽",
  },
};

function getTampilan(event) {
  const kategori = event.kategori_event?.nama || "Lainnya";

  return (
    tampilanKategori[kategori] || {
      warna: "from-blue-600 to-indigo-700",
      icon: "🎫",
    }
  );
}

function formatTanggal(tanggal) {
  if (!tanggal) return "Tanggal belum ditentukan";

  return new Date(tanggal).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getHargaEvent(event) {
  const kategoriTiket = event.kategori_tiket || [];

  if (kategoriTiket.length === 0) {
    return "Belum tersedia";
  }

  const hargaTermurah = Math.min(
    ...kategoriTiket.map((tiket) => Number(tiket.harga) || 0)
  );

  return hargaTermurah === 0
    ? "Gratis"
    : formatRupiah(hargaTermurah);
}

export default function JelajahiAcara() {
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");
  const [now, setNow] = useState(() => Date.now());

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");
  const isLoggedIn = Boolean(token);
  const isPanitia = isLoggedIn && getStoredRole() === "panitia";

  // Mengambil data acara dari Laravel API
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/event`);

        if (!response.ok) {
          throw new Error("Gagal mengambil data acara dari server.");
        }

        const result = await response.json();

        setEvents(result.data || []);
      } catch (err) {
        setError(
          err.message || "Terjadi kesalahan saat mengambil data acara."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    const interval = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const summary = isLoggedIn ? getUserCollectionSummary(now) : null;

  // Membuat pilihan kategori secara otomatis dari database
  const daftarKategori = useMemo(() => {
    const kategoriUnik = [
      ...new Set(
        events
          .map((event) => event.kategori_event?.nama)
          .filter(Boolean)
      ),
    ];

    return kategoriUnik;
  }, [events]);

  // Pencarian dan filter acara
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const namaAcara = (event.judul || "").toLowerCase();
      const namaKategori = event.kategori_event?.nama || "";

      const cocokNama = namaAcara.includes(search.toLowerCase());

      const cocokKategori =
        kategori === "Semua" || namaKategori === kategori;

      return cocokNama && cocokKategori;
    });
  }, [events, search, kategori]);

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-sm font-semibold text-slate-600 hover:text-blue-700"
            >
              Beranda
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
                  className="rounded-xl bg-[#1F52C7] px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-800"
                >
                  Panel Panitia
                </Link>

                <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
              </>
            ) : isLoggedIn ? (
              <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
            ) : (
              <>
                <Link
                  to="/panitia/pilih-event"
                  className="hidden text-sm font-semibold text-slate-600 hover:text-blue-700 sm:block"
                >
                  Check-in
                </Link>

                <Link
                  to="/login"
                  className="rounded-xl bg-[#1F52C7] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
                >
                  Masuk
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
        {/* Kumpulan Reservasi dan E-Ticket */}
        {isLoggedIn &&
          summary &&
          (summary.activeReservations.length > 0 ||
            summary.tickets.length > 0) && (
            <section className="mb-10 rounded-3xl border border-blue-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold">
                    Kumpulan Reservasi &amp; Tiket Saya
                  </h2>

                  <p className="text-xs text-slate-500">
                    {summary.activeReservations.length} menunggu konfirmasi •{" "}
                    {summary.tickets.length} E-Ticket terbit
                  </p>
                </div>

                <Link
                  to="/tiket-saya"
                  className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-[#1F52C7] transition hover:bg-blue-100"
                >
                  Lihat Semua →
                </Link>
              </div>

              {summary.activeReservations.length > 0 && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {summary.activeReservations.map((item) => {
                    const rem = getRemainingSeconds(item.expiresAt, now);

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#13294F]">
                            {item.event?.judul || item.event?.nama}
                          </p>

                          <p className="text-xs text-amber-800">
                            {item.jumlah} tiket • {formatRupiah(item.total)} •{" "}
                            <span className="font-mono font-bold">
                              {formatCountdown(rem)}
                            </span>
                          </p>
                        </div>

                        <Link
                          to={`/reservasi/checkout/${item.id}`}
                          className="shrink-0 rounded-xl bg-[#1F52C7] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800"
                        >
                          Checkout
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-[#1F52C7]">
            Jelajahi CampusTix
          </p>

          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Temukan Acara Favoritmu
          </h1>

          <p className="mt-3 text-slate-500">
            Pilih acara menarik dan dapatkan tiketnya dengan mudah.
          </p>
        </div>

        {/* Pencarian dan Filter */}
        <div className="mt-8 flex flex-col gap-4 md:flex-row">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama acara..."
            className="w-full rounded-xl border border-blue-100 bg-white px-5 py-3 outline-none transition focus:border-blue-500 md:max-w-md"
          />

          <select
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            className="rounded-xl border border-blue-100 bg-white px-5 py-3 outline-none focus:border-blue-500"
          >
            <option value="Semua">Semua Kategori</option>

            {daftarKategori.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-10 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Daftar Acara</h2>

          <span className="text-sm text-slate-500">
            {filteredEvents.length} acara ditemukan
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="mt-10 rounded-2xl bg-white p-12 text-center">
            <p className="text-lg font-bold text-[#1F52C7]">
              Memuat daftar acara...
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Mohon tunggu sebentar.
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="mt-10 rounded-2xl border border-rose-200 bg-white p-12 text-center">
            <p className="text-4xl">⚠️</p>
            <h3 className="mt-4 font-bold text-rose-600">
              Gagal Memuat Acara
            </h3>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-[#1F52C7] px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Daftar Acara */}
        {!loading && !error && filteredEvents.length > 0 && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => {
              const activeForEvent = summary?.activeReservations.find(
                (r) => String(r.event?.id) === String(event.id)
              );

              const rem = activeForEvent
                ? getRemainingSeconds(activeForEvent.expiresAt, now)
                : 0;

              const tampilan = getTampilan(event);

              return (
                <article
                  key={event.id}
                  className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
                >
                  <div
                    className={`flex h-48 items-center justify-center bg-gradient-to-br ${tampilan.warna}`}
                  >
                    <span className="text-7xl">{tampilan.icon}</span>
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1F52C7]">
                        {event.kategori_event?.nama || "Lainnya"}
                      </span>

                      {activeForEvent && (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold font-mono text-amber-800">
                          ⏳ {formatCountdown(rem)}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-extrabold">
                      {event.judul}
                    </h3>

                    <div className="mt-4 space-y-2 text-sm text-slate-500">
                      <p>📅 {formatTanggal(event.waktu_mulai)}</p>
                      <p>📍 {event.lokasi}</p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xs text-slate-400">
                          Harga mulai dari
                        </p>

                        <p className="mt-1 font-extrabold text-[#1F52C7]">
                          {getHargaEvent(event)}
                        </p>
                      </div>

                      {activeForEvent ? (
                        <Link
                          to={`/reservasi/checkout/${activeForEvent.id}`}
                          className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-600"
                        >
                          Lanjutkan
                        </Link>
                      ) : (
                        <Link
                          to={`/acara/${event.id}`}
                          state={{ event }}
                          className="rounded-xl bg-[#1F52C7] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
                        >
                          Lihat Detail
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Data kosong */}
        {!loading && !error && filteredEvents.length === 0 && (
          <div className="mt-10 rounded-2xl bg-white p-12 text-center">
            <p className="text-4xl">🔍</p>

            <h3 className="mt-4 font-bold">Acara tidak ditemukan</h3>

            <p className="mt-2 text-sm text-slate-500">
              Coba gunakan kata kunci atau kategori lainnya.
            </p>
          </div>
        )}
      </main>

      <footer className="mt-12 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}