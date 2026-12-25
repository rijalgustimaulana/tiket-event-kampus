import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import LogoutButton from "./components/LogoutButton";
import {
  cancelReservation,
  confirmReservation,
  formatCountdown,
  formatRupiah,
  getRemainingSeconds,
  getReservationById,
  getUserReservations,
} from "./utils/reservationStorage";

function resolveReservation(reservationId, stateReservation, now) {
  if (reservationId) {
    return getReservationById(reservationId, now);
  }
  if (stateReservation?.id) {
    return getReservationById(stateReservation.id, now);
  }
  const active = getUserReservations(now).find(
    (r) => r.status === "aktif" && Number(r.expiresAt) > now
  );
  return active || null;
}

export default function CheckoutReservasi() {
  const { reservationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [now, setNow] = useState(() => Date.now());
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [reservasi, setReservasi] = useState(() =>
    resolveReservation(reservationId, location.state?.reservation, Date.now())
  );

  const [otherActive, setOtherActive] = useState([]);

  useEffect(() => {
    const currentNow = Date.now();
    const resolved = resolveReservation(
      reservationId,
      location.state?.reservation,
      currentNow
    );
    setReservasi(resolved);
    setNow(currentNow);
    setErrorMsg("");

    const allActive = getUserReservations(currentNow).filter(
      (r) =>
        r.status === "aktif" &&
        Number(r.expiresAt) > currentNow &&
        String(r.id) !== String(resolved?.id)
    );
    setOtherActive(allActive);
  }, [reservationId, location.state]);

  // Jika sudah dikonfirmasi sebelumnya, langsung tampilkan E-Ticket-nya
  useEffect(() => {
    if (reservasi?.status === "dikonfirmasi") {
      navigate(`/e-ticket/${reservasi.id}`, { replace: true });
    }
  }, [reservasi, navigate]);

  // Countdown tick tiap 1 detik berdasarkan expiresAt asli
  useEffect(() => {
    const interval = setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      setReservasi((prev) => {
        if (!prev) return prev;
        if (prev.status === "aktif" && Number(prev.expiresAt) <= currentNow) {
          return getReservationById(prev.id, currentNow) || {
            ...prev,
            status: "kedaluwarsa",
          };
        }
        return prev;
      });
      setOtherActive(
        getUserReservations(currentNow).filter(
          (r) =>
            r.status === "aktif" &&
            Number(r.expiresAt) > currentNow &&
            String(r.id) !== String(reservasi?.id)
        )
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [reservasi?.id]);

  if (!reservasi || !reservasi.event) {
    return (
      <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
        <header className="border-b border-blue-100 bg-white">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <Link to="/" className="text-xl font-extrabold">
              Campus<span className="text-[#1F52C7]">Tix</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link
                to="/tiket-saya"
                className="text-sm font-semibold text-slate-600 hover:text-blue-700"
              >
                Tiket Saya
              </Link>
              <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
            </div>
          </nav>
        </header>

        <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-20 text-center">
          <div className="text-6xl">🎟️</div>
          <h1 className="mt-5 text-2xl font-extrabold">
            Tidak ada reservasi aktif untuk di-checkout
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Pilih acara terlebih dahulu atau cek kumpulan tiket &amp; riwayat
            reservasi milikmu.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/acara"
              className="rounded-xl bg-[#1F52C7] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              Jelajahi Acara
            </Link>
            <Link
              to="/tiket-saya"
              className="rounded-xl border border-blue-200 bg-white px-6 py-3 text-sm font-bold text-[#1F52C7] hover:bg-blue-50"
            >
              Lihat Tiket Saya
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const { event, nama, email, telepon } = reservasi;
  const jumlah = Number(reservasi.jumlah) || 1;
  const total = Number(reservasi.total) || 0;
  const sisaWaktu = getRemainingSeconds(reservasi.expiresAt, now);
  const isExpired =
    reservasi.status === "kedaluwarsa" ||
    (reservasi.status === "aktif" && sisaWaktu === 0);
  const isCancelled = reservasi.status === "dibatalkan";
  const isUrgent = !isExpired && !isCancelled && sisaWaktu <= 120;

  async function handleKonfirmasi() {
    if (submitting) return;
    setErrorMsg("");
    setSubmitting(true);

    try {
      // Sesuai kontrak: POST /api/v1/reservasi/{id}/konfirmasi
      const res = await api.post(`/reservasi/${reservasi.id}/konfirmasi`, {});
      const payload = res.data || {};
      const confirmedData = payload.data ?? payload;

      navigate(`/e-ticket/${reservasi.id}`, {
        replace: true,
        state: {
          justConfirmed: true,
          reservationId: reservasi.id,
          tickets: confirmedData.tiket ?? confirmedData.tickets ?? [],
        },
      });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 409 || status === 410) {
        setErrorMsg("Waktu reservasi telah habis atau kedaluwarsa (410 Gone / 409 Conflict). Silakan pesan ulang.");
        setReservasi((prev) => ({ ...prev, status: "kedaluwarsa" }));
      } else {
        setErrorMsg(
          err?.response?.data?.message ||
            err?.message ||
            "Gagal mengonfirmasi reservasi."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleBatalkan() {
    const yakin = window.confirm(
      "Yakin ingin membatalkan reservasi ini? Waktu tunggu akan dihentikan."
    );
    if (!yakin) return;

    cancelReservation(reservasi.id);
    navigate("/tiket-saya", { replace: true });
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

      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-9">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-3xl">
              🎟️
            </div>

            <h1 className="mt-5 text-2xl font-extrabold sm:text-3xl">
              Checkout &amp; Konfirmasi Reservasi
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Kode Reservasi:{" "}
              <span className="font-mono font-bold text-[#13294F]">
                {reservasi.id}
              </span>
            </p>
          </div>

          {/* COUNTDOWN */}
          <div
            className={`mt-8 rounded-2xl p-5 text-center border ${
              isExpired || isCancelled
                ? "border-red-200 bg-red-50"
                : isUrgent
                  ? "border-amber-200 bg-amber-50"
                  : "border-blue-100 bg-blue-50"
            }`}
          >
            <p className="text-sm font-semibold text-slate-700">
              {isExpired
                ? "Waktu reservasi telah habis (410 Gone)"
                : isCancelled
                  ? "Reservasi ini telah dibatalkan"
                  : "Selesaikan konfirmasi sebelum waktu habis"}
            </p>

            <p
              className={`mt-2 text-4xl font-extrabold tabular-nums ${
                isExpired || isCancelled
                  ? "text-red-600"
                  : isUrgent
                    ? "text-amber-600"
                    : "text-[#1F52C7]"
              }`}
            >
              {isCancelled ? "--:--" : formatCountdown(sisaWaktu)}
            </p>

            {isUrgent && (
              <p className="mt-2 text-xs font-semibold text-amber-700">
                Kurang dari 2 menit tersisa! Segera konfirmasi agar kuota tidak
                hangus.
              </p>
            )}

            {isExpired && (
              <p className="mt-2 text-sm font-semibold text-red-700">
                Kursi yang ditahan sudah dilepas kembali. Silakan pesan ulang
                dari halaman acara.
              </p>
            )}
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {/* DETAIL ACARA */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold">Detail Acara</h2>

            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 sm:flex-row sm:items-center">
              <div
                className={`flex h-24 w-full shrink-0 items-center justify-center rounded-xl bg-gradient-to-br sm:w-32 ${
                  event.warna || "from-blue-600 to-indigo-700"
                }`}
              >
                <span className="text-5xl">{event.icon || "🎟️"}</span>
              </div>

              <div className="flex-1">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1F52C7]">
                  {event.kategori || "Event"}
                </span>
                <h3 className="mt-2 text-lg font-extrabold">{event.nama}</h3>
                <div className="mt-2 space-y-1 text-sm text-slate-500">
                  <p>📅 {event.tanggal}</p>
                  <p>📍 {event.lokasi}</p>
                </div>
              </div>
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
                    {formatRupiah(total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* BUTTON AKSI */}
          {isExpired || isCancelled ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={`/acara/${event.id}`}
                state={{ event }}
                className="flex-1 rounded-xl bg-[#1F52C7] px-6 py-4 text-center font-bold text-white transition hover:bg-blue-800"
              >
                Pesan Ulang di Detail Acara
              </Link>
              <Link
                to="/tiket-saya"
                className="rounded-xl border border-slate-200 px-6 py-4 text-center font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Lihat Tiket Saya
              </Link>
            </div>
          ) : (
            <div className="mt-8 space-y-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleKonfirmasi}
                className="w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-gray-400 cursor-pointer"
              >
                {submitting
                  ? "Menerbitkan E-Ticket..."
                  : "Konfirmasi Reservasi & Terbitkan E-Ticket"}
              </button>

              <button
                type="button"
                onClick={handleBatalkan}
                className="w-full rounded-xl border border-rose-200 bg-white px-6 py-3 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
              >
                Batalkan Reservasi
              </button>
            </div>
          )}

          <p className="mt-5 text-center text-xs text-slate-400">
            Keluar dari halaman ini tidak akan mereset timer reservasi. Kamu
            dapat melanjutkannya kapan saja lewat menu{" "}
            <Link to="/tiket-saya" className="font-semibold text-[#1F52C7] hover:underline">
              Tiket Saya
            </Link>{" "}
            sebelum waktu habis.
          </p>
        </div>

        {/* RESERVASI AKTIF LAINNYA */}
        {otherActive.length > 0 && (
          <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm sm:p-7">
            <h2 className="text-lg font-extrabold">
              Reservasi Aktif Lainnya ({otherActive.length})
            </h2>
            <div className="mt-4 space-y-3">
              {otherActive.map((item) => {
                const rem = getRemainingSeconds(item.expiresAt, now);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-100 bg-[#ECF2FB]/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-bold">{item.event?.nama}</p>
                      <p className="text-xs text-slate-500">
                        {item.jumlah} tiket • Sisa waktu{" "}
                        <span className="font-mono font-bold text-[#1F52C7]">
                          {formatCountdown(rem)}
                        </span>
                      </p>
                    </div>
                    <Link
                      to={`/reservasi/checkout/${item.id}`}
                      className="rounded-xl bg-[#1F52C7] px-4 py-2 text-center text-sm font-bold text-white hover:bg-blue-800"
                    >
                      Lanjutkan
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="mt-10 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}