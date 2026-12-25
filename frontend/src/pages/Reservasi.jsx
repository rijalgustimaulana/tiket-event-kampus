import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api, ConflictError, ValidationError } from "../api";
import LogoutButton from "../components/LogoutButton";
import {
  cancelReservation,
  createReservation,
  formatCountdown,
  formatRupiah,
  getEventTicketStats,
  getRemainingSeconds,
  parseHarga,
} from "../utils/reservationStorage";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Reservasi() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const eventState = location.state?.event;
  const storedUser = getStoredUser();

  const [event, setEvent] = useState(eventState || null);
  const [loadingEvent, setLoadingEvent] = useState(!eventState);
  const [now, setNow] = useState(() => Date.now());
  const [nama, setNama] = useState(
    () => storedUser?.nama || storedUser?.name || ""
  );
  const [email, setEmail] = useState(() => storedUser?.email || "");
  const [telepon, setTelepon] = useState("");
  const [jumlah, setJumlah] = useState("1");
  const [errorMsg, setErrorMsg] = useState("");
  const [validationErrors, setValidationErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (!event) {
      setLoadingEvent(true);
      api.get(`/event/${id}`)
        .then((res) => {
          const data = res.data?.data ?? res.data ?? null;
          if (mounted && data) setEvent(data);
        })
        .catch(() => {
          if (mounted) setErrorMsg("Gagal memuat detail event.");
        })
        .finally(() => {
          if (mounted) setLoadingEvent(false);
        });
    }
    return () => { mounted = false; };
  }, [id, event]);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!event || String(event.id) !== id) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">🔍</div>
        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Data acara untuk reservasi tidak ditemukan
        </h1>
        <p className="mt-2 text-slate-500">
          Silakan pilih acara kembali dari halaman Jelajahi Acara.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/acara"
            className="rounded-xl bg-[#1F52C7] px-6 py-3 font-bold text-white hover:bg-blue-800"
          >
            Kembali ke Daftar Acara
          </Link>
          <Link
            to="/tiket-saya"
            className="rounded-xl border border-blue-200 bg-white px-6 py-3 font-bold text-[#1F52C7] hover:bg-blue-50"
          >
            Lihat Tiket Saya
          </Link>
        </div>
      </div>
    );
  }

  const stats = getEventTicketStats(event.id, now);
  const { activeReservation, confirmedCount, remainingQuota } = stats;
  const harga = parseHarga(event.harga);
  const maxSelectable = Math.max(1, remainingQuota);
  const qty = Math.min(Number(jumlah) || 1, maxSelectable);
  const total = harga * qty;

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    setValidationErrors({});
    setSubmitting(true);

    try {
      const res = await api.post(`/event/${event.id}/reservasi`, {
        nama,
        email,
        telepon,
        jumlah: qty,
        qty,
      });

      const payload = res.data || {};
      const reservationData = payload.data ?? payload;

      const expiresAt = reservationData.expires_at
        ? new Date(reservationData.expires_at).getTime()
        : Date.now() + 10 * 60 * 1000;

      const normalizedReservation = {
        id: reservationData.id || reservationData.reservation_id || `RSV-${Date.now()}`,
        event,
        nama: reservationData.nama || nama,
        email: reservationData.email || email,
        telepon: reservationData.telepon || telepon,
        jumlah: reservationData.jumlah || qty,
        total: reservationData.total || total,
        expiresAt,
        status: "aktif",
      };

      navigate(`/reservasi/checkout/${normalizedReservation.id}`, {
        state: { reservation: normalizedReservation },
      });
    } catch (err) {
      if (err instanceof ValidationError) {
        setErrorMsg(err.message || "Validasi gagal. Periksa kembali form Anda.");
        setValidationErrors(err.details || {});
      } else if (err instanceof ConflictError) {
        setErrorMsg(err.message || "Konflik aturan bisnis: Kuota habis atau melebihi batas maksimal 2 tiket.");
      } else {
        setErrorMsg(
          err?.response?.data?.message ||
            err?.message ||
            "Gagal melakukan reservasi. Silakan coba lagi."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleBatalkanLama() {
    if (!activeReservation) return;
    const yakin = window.confirm(
      "Batalkan reservasi aktif sebelumnya agar kamu bisa membuat pesanan baru?"
    );
    if (!yakin) return;
    cancelReservation(activeReservation.id);
    setNow(Date.now());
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
              Acara
            </Link>
            <Link
              to="/tiket-saya"
              className="text-sm font-semibold text-[#1F52C7] hover:underline"
            >
              Tiket Saya
            </Link>
            <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm font-bold uppercase tracking-widest text-[#1F52C7]">
          Reservasi Tiket
        </p>
        <h1 className="mt-3 text-3xl font-extrabold">
          Lengkapi Data Reservasi
        </h1>
        <p className="mt-3 text-slate-500">
          Isi informasi peserta untuk melanjutkan pemesanan tiket (maksimal 2
          tiket per akun per event).
        </p>

        {/* Jika sudah ada reservasi aktif untuk event ini: JANGAN reset ke 10 menit */}
        {activeReservation ? (
          <div className="mt-10 rounded-3xl border border-blue-200 bg-white p-8 shadow-sm">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-800">
              Reservasi Aktif Berjalan • Sisa waktu{" "}
              <span className="font-mono">
                {formatCountdown(
                  getRemainingSeconds(activeReservation.expiresAt, now)
                )}
              </span>
            </span>

            <h2 className="mt-4 text-2xl font-extrabold">
              Kamu sudah menahan kursi untuk {event.nama}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Timer terus berjalan dari reservasi sebelumnya dan tidak dimulai
              ulang dari 10 menit. Lanjutkan konfirmasi sebelum waktu habis agar
              tidak perlu reservasi ulang.
            </p>

            <div className="mt-6 grid gap-3 rounded-2xl bg-[#ECF2FB] p-5 text-sm sm:grid-cols-2">
              <p>
                <strong>Kode:</strong>{" "}
                <span className="font-mono">{activeReservation.id}</span>
              </p>
              <p>
                <strong>Nama:</strong> {activeReservation.nama}
              </p>
              <p>
                <strong>Jumlah Tiket:</strong> {activeReservation.jumlah} Tiket
              </p>
              <p>
                <strong>Total:</strong>{" "}
                {formatRupiah(activeReservation.total)}
              </p>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to={`/reservasi/checkout/${activeReservation.id}`}
                className="rounded-xl bg-[#1F52C7] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Lanjutkan Checkout (
                {formatCountdown(
                  getRemainingSeconds(activeReservation.expiresAt, now)
                )}
                )
              </Link>
              <button
                type="button"
                onClick={handleBatalkanLama}
                className="rounded-xl border border-rose-200 bg-white px-5 py-3.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
              >
                Batalkan &amp; Buat Baru
              </button>
            </div>
          </div>
        ) : remainingQuota === 0 ? (
          <div className="mt-10 rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-extrabold text-[#13294F]">
              Batas 2 tiket untuk acara ini sudah tercapai
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Kamu sudah memiliki {confirmedCount} E-Ticket terkonfirmasi untuk{" "}
              {event.nama}.
            </p>
            <Link
              to="/tiket-saya"
              className="mt-6 inline-block rounded-xl bg-[#1F52C7] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              Lihat E-Ticket Saya
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl bg-white p-7 shadow-sm sm:p-9"
            >
              <h2 className="text-xl font-extrabold">Data Peserta</h2>
              <p className="mt-2 text-sm text-slate-500">
                Pastikan data yang dimasukkan sudah benar.
                {confirmedCount > 0 &&
                  ` (Kamu sudah memiliki ${confirmedCount} tiket — sisa kuota akun: ${remainingQuota} tiket)`}
              </p>

              {errorMsg && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="mt-7 space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {validationErrors.nama && (
                    <p className="mt-1 text-xs text-red-600">{Array.isArray(validationErrors.nama) ? validationErrors.nama[0] : validationErrors.nama}</p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {validationErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{Array.isArray(validationErrors.email) ? validationErrors.email[0] : validationErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Nomor HP
                  </label>
                  <input
                    type="tel"
                    required
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  {validationErrors.telepon && (
                    <p className="mt-1 text-xs text-red-600">{Array.isArray(validationErrors.telepon) ? validationErrors.telepon[0] : validationErrors.telepon}</p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Jumlah Tiket
                  </label>
                  <select
                    value={String(qty)}
                    onChange={(e) => setJumlah(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="1">1 Tiket</option>
                    {remainingQuota >= 2 && (
                      <option value="2">2 Tiket</option>
                    )}
                  </select>
                  {validationErrors.jumlah && (
                    <p className="mt-1 text-xs text-red-600">{Array.isArray(validationErrors.jumlah) ? validationErrors.jumlah[0] : validationErrors.jumlah}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-8 w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? "Memproses Reservasi..." : "Lanjutkan ke Checkout (Tahan 10 Menit)"}
              </button>
            </form>

            <aside className="h-fit rounded-3xl bg-white p-7 shadow-sm">
              <h2 className="text-xl font-extrabold">Ringkasan Pesanan</h2>

              <div
                className={`mt-6 flex h-36 items-center justify-center rounded-2xl bg-gradient-to-br ${event.warna}`}
              >
                <span className="text-6xl">{event.icon}</span>
              </div>

              <h3 className="mt-5 text-lg font-extrabold">{event.nama}</h3>
              <p className="mt-2 text-sm text-slate-500">📅 {event.tanggal}</p>
              <p className="mt-2 text-sm text-slate-500">📍 {event.lokasi}</p>

              <div className="my-6 border-t border-slate-100" />

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Harga tiket</span>
                <span className="font-bold">{formatRupiah(harga)}</span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-slate-500">Jumlah tiket</span>
                <span className="font-bold">{qty}</span>
              </div>

              <div className="my-6 border-t border-slate-100" />

              <div className="flex justify-between gap-3">
                <span className="font-bold">Total Pembayaran</span>
                <span className="text-lg font-extrabold text-[#1F52C7]">
                  {formatRupiah(total)}
                </span>
              </div>
            </aside>
          </div>
        )}
      </main>

      <footer className="mt-12 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}