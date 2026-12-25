import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, ValidationError } from "../api";
import LogoutButton from "../components/LogoutButton";
import {
  formatCountdown,
  formatRupiah,
  getRemainingSeconds,
  getStoredRole,
  getUserCollectionSummary,
} from "../utils/reservationStorage";

// Fallback warna & icon berdasarkan kategori (untuk kompatibilitas UI)
const KATEGORI_STYLE = {
  Seminar: { warna: "from-blue-600 to-indigo-700", icon: "🤖" },
  Lokakarya: { warna: "from-cyan-600 to-blue-700", icon: "🎨" },
  Musik: { warna: "from-purple-600 to-pink-600", icon: "🎵" },
  Olahraga: { warna: "from-orange-500 to-red-600", icon: "⚽" },
  default: { warna: "from-slate-500 to-slate-700", icon: "🎟️" },
};

function enrichEvent(event) {
  const style = KATEGORI_STYLE[event.kategori] || KATEGORI_STYLE.default;
  return {
    ...event,
    warna: event.warna || style.warna,
    icon: event.icon || style.icon,
    tanggal: event.tanggal || event.tanggal_mulai || "-",
    lokasi: event.lokasi || event.location || "-",
    harga: event.harga || (event.harga_tiket !== undefined ? `Rp${Number(event.harga_tiket).toLocaleString("id-ID")}` : "Gratis"),
    nama: event.nama || event.judul || event.title || "Acara Tanpa Nama",
    kategori: event.kategori || event.category || "Umum",
  };
}

export default function JelajahiAcara() {
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");
  const [now, setNow] = useState(() => Date.now());
  const [events, setEvents] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tanggalMulaiError, setTanggalMulaiError] = useState("");

  const token = localStorage.getItem("token");
  const isLoggedIn = Boolean(token);
  const isPanitia = isLoggedIn && getStoredRole() === "panitia";

  // Fetch kategori event untuk dropdown
  useEffect(() => {
    api.get("/kategori-event")
      .then((res) => {
        const data = res.data?.data ?? res.data ?? [];
        const list = Array.isArray(data) ? data.map((k) => k.nama || k.name || k).filter(Boolean) : [];
        setKategoriList(["Semua", ...new Set(list)]);
      })
      .catch(() => {
        // Fallback ke daftar statis jika gagal
        setKategoriList(["Semua", "Seminar", "Lokakarya", "Musik", "Olahraga"]);
      });
  }, []);

  // Fetch event dengan filter query parameter
  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    setTanggalMulaiError("");

    const params = new URLSearchParams();
    if (kategori !== "Semua") params.append("kategori", kategori);
    // tanggal_mulai bisa ditambahkan nanti jika ada UI date picker
    // if (tanggalMulai) params.append("tanggal_mulai", tanggalMulai);

    try {
      const res = await api.get("/event", { params });
      const data = res.data?.data ?? res.data ?? [];
      const list = Array.isArray(data) ? data.map(enrichEvent) : [];
      setEvents(list);
    } catch (err) {
      if (err instanceof ValidationError) {
        // Tangani 422 - tampilkan error field tanggal_mulai jika ada
        if (err.details?.tanggal_mulai) {
          setTanggalMulaiError(err.details.tanggal_mulai);
        } else {
          setError(err.message || "Format filter tidak valid");
        }
        setEvents([]);
      } else {
        setError(err?.message || "Gagal memuat daftar acara");
        setEvents([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [kategori]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  const summary = isLoggedIn ? getUserCollectionSummary(now) : null;

  // Filter lokal hanya untuk search nama (kategori sudah di-filter di server)
  const filteredEvents = useMemo(() => {
    return events.filter((event) =>
      event.nama.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, events]);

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
        {/* Kumpulan Reservasi & E-Ticket Saya saat keluar dari Detail Acara */}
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
                            {item.event?.nama}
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
            {kategoriList.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>

        {tanggalMulaiError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {tanggalMulaiError}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-10 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Daftar Acara</h2>
          <span className="text-sm text-slate-500">
            {filteredEvents.length} acara ditemukan
          </span>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <article key={i} className="overflow-hidden rounded-2xl border border-blue-100 bg-white animate-pulse">
                <div className="flex h-48 bg-slate-200" />
                <div className="p-6 space-y-4">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-6 bg-slate-200 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-200 rounded w-1/4" />
                </div>
              </article>
            ))}
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => {
              const activeForEvent = summary?.activeReservations.find(
                (r) => String(r.event?.id) === String(event.id)
              );
              const rem = activeForEvent
                ? getRemainingSeconds(activeForEvent.expiresAt, now)
                : 0;

              return (
                <article
                  key={event.id}
                  className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
                >
                  <div
                    className={`flex h-48 items-center justify-center bg-gradient-to-br ${event.warna}`}
                  >
                    <span className="text-7xl">{event.icon}</span>
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1F52C7]">
                        {event.kategori}
                      </span>
                      {activeForEvent && (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold font-mono text-amber-800">
                          ⏳ {formatCountdown(rem)}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-extrabold">
                      {event.nama}
                    </h3>

                    <div className="mt-4 space-y-2 text-sm text-slate-500">
                      <p>📅 {event.tanggal}</p>
                      <p>📍 {event.lokasi}</p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-xs text-slate-400">Harga tiket</p>
                        <p className="mt-1 font-extrabold text-[#1F52C7]">
                          {event.harga}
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
        ) : (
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