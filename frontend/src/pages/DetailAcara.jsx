import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api";
import LogoutButton from "../components/LogoutButton";
import {
  formatCountdown,
  getEventTicketStats,
  getRemainingSeconds,
  getStoredRole,
  getUserCollectionSummary,
} from "../utils/reservationStorage";

// Fallback warna & icon berdasarkan kategori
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

export default function DetailAcara() {
  const { id } = useParams();
  const location = useLocation();
  const eventFromState = location.state?.event;

  const [now, setNow] = useState(() => Date.now());
  const [event, setEvent] = useState(null);
  const [kategoriTiket, setKategoriTiket] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const isLoggedIn = Boolean(localStorage.getItem("token"));
  const isPanitia = isLoggedIn && getStoredRole() === "panitia";

  // Fetch event detail + kategori tiket
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError("");
    setNotFound(false);

    const fetchData = async () => {
      try {
        // Fetch event detail
        const eventRes = await api.get(`/event/${id}`);
        const eventData = eventRes.data?.data ?? eventRes.data ?? null;
        if (!eventData) throw new Error("Event tidak ditemukan");

        const enriched = enrichEvent(eventData);
        if (mounted) setEvent(enriched);

        // Fetch kategori tiket (sisa kuota per kategori)
        try {
          const ktRes = await api.get(`/event/${id}/kategori-tiket`);
          const ktData = ktRes.data?.data ?? ktRes.data ?? [];
          if (mounted) setKategoriTiket(Array.isArray(ktData) ? ktData : []);
        } catch {
          if (mounted) setKategoriTiket([]);
        }
      } catch (err) {
        if (!mounted) return;
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setError(err?.message || "Gagal memuat detail acara");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    // Jika sudah ada data dari state (navigasi dari JelajahiAcara), gunakan dulu
    // lalu refresh dari server untuk data terbaru (kuota, dll)
    if (eventFromState && String(eventFromState.id) === id) {
      setEvent(enrichEvent(eventFromState));
      // Fetch kategori tiket saja untuk data kuota terbaru
      api.get(`/event/${id}/kategori-tiket`)
        .then((res) => {
          const data = res.data?.data ?? res.data ?? [];
          if (mounted) setKategoriTiket(Array.isArray(data) ? data : []);
        })
        .catch(() => { if (mounted) setKategoriTiket([]); })
        .finally(() => { if (mounted) setLoading(false); });
    } else {
      fetchData();
    }

    return () => { mounted = false; };
  }, [id, eventFromState]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#ECF2FB] flex items-center justify-center">
        <div className="animate-pulse max-w-6xl mx-auto px-6 py-12">
          <div className="h-8 bg-slate-200 rounded w-1/4 mb-8" />
          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            <div className="h-96 bg-slate-200 rounded-3xl" />
            <div className="h-96 bg-slate-200 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  // 404 Not Found
  if (notFound || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">🔍</div>
        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Detail acara tidak ditemukan
        </h1>
        <p className="mt-2 text-slate-500">
          Acara dengan ID tersebut tidak ada atau sudah dihapus.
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

  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">⚠️</div>
        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Gagal memuat detail acara
        </h1>
        <p className="mt-2 text-slate-500">{error}</p>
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

  // Hitung total sisa kuota dari kategori tiket (server)
  const totalSisaKuotaServer = kategoriTiket.reduce((sum, kt) => {
    const sisa = Number(kt.sisa_kuota ?? kt.remaining_quota ?? kt.kuota_tersisa ?? 0);
    return sum + sisa;
  }, 0);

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

              {/* Kategori Tiket & Sisa Kuota dari Server */}
              {kategoriTiket.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-extrabold">Kategori Tiket &amp; Sisa Kuota</h3>
                  <div className="mt-3 space-y-3">
                    {kategoriTiket.map((kt, idx) => {
                      const nama = kt.nama || kt.name || kt.kategori || `Kategori ${idx + 1}`;
                      const sisa = Number(kt.sisa_kuota ?? kt.remaining_quota ?? kt.kuota_tersisa ?? 0);
                      const total = Number(kt.total_kuota ?? kt.quota ?? kt.kuota ?? 0);
                      const harga = kt.harga_tiket !== undefined ? `Rp${Number(kt.harga_tiket).toLocaleString("id-ID")}` : (kt.harga || "Gratis");
                      const habis = sisa === 0;
                      return (
                        <div
                          key={kt.id ?? idx}
                          className={`rounded-xl p-4 border ${habis ? "border-emerald-200 bg-emerald-50" : "border-blue-100 bg-white"}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="font-bold text-[#13294F]">{nama}</p>
                              <p className="text-xs text-slate-500">{harga}</p>
                            </div>
                            <div className="text-right">
                              <p className={`font-extrabold ${habis ? "text-emerald-700" : "text-[#1F52C7]"}`}>
                                Sisa: {sisa} {total > 0 ? `dari ${total}` : ""}
                              </p>
                              {habis && (
                                <p className="text-xs font-semibold text-emerald-700">Kuota habis</p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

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