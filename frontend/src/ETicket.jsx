import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { api } from "./api";
import LogoutButton from "./components/LogoutButton";
import {
  cancelReservation,
  formatCountdown,
  formatRupiah,
  getRemainingSeconds,
  getUserReservations,
  getUserTickets,
} from "./utils/reservationStorage";

function formatDateTime(timestamp) {
  if (!timestamp) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(timestamp));
  } catch {
    return "-";
  }
}

export default function ETicket() {
  const { reservationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const justConfirmed = Boolean(location.state?.justConfirmed);

  const [now, setNow] = useState(() => Date.now());
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [reservations, setReservations] = useState(() =>
    getUserReservations(Date.now())
  );
  const [copiedCode, setCopiedCode] = useState("");
  const [showAll, setShowAll] = useState(!reservationId);

  const [activeTab, setActiveTab] = useState(() => {
    if (reservationId) return "tickets";
    return "tickets";
  });

  useEffect(() => {
    let mounted = true;
    setLoadingTickets(true);
    api.get("/tiket")
      .then((res) => {
        const payload = res.data || {};
        const data = payload.data ?? payload;
        const list = Array.isArray(data) ? data : [];
        if (mounted && list.length > 0) {
          // Normalisasi tiket dari server
          const normalized = list.map((t) => ({
            id: t.id || t.ticket_id,
            kode: t.kode || t.ticket_code || t.code,
            reservationId: t.reservation_id || t.reservasi_id,
            event: t.event || {
              id: t.event_id,
              nama: t.event_name || t.event?.nama,
              tanggal: t.tanggal || t.event_date,
              lokasi: t.lokasi || t.event_location,
            },
            namaPemesan: t.nama_pemesan || t.participant_name || t.name,
            emailPemesan: t.email_pemesan || t.email,
            kategoriTiket: t.kategori_tiket || t.ticket_category || "Umum",
            hargaSatuan: t.harga_satuan || t.price || 0,
            nomorKursi: t.nomor_kursi || t.seat_number || 1,
            totalTiketPesanan: t.total_tiket_pesanan || 1,
            status: t.status || "valid",
            issuedAt: t.issued_at ? new Date(t.issued_at).getTime() : Date.now(),
          }));
          setTickets(normalized);
        } else if (mounted) {
          // Fallback ke local storage jika server kosong
          setTickets(getUserTickets());
        }
      })
      .catch(() => {
        if (mounted) setTickets(getUserTickets());
      })
      .finally(() => {
        if (mounted) setLoadingTickets(false);
      });

    setShowAll(!reservationId);
    if (reservationId) setActiveTab("tickets");
    setReservations(getUserReservations(Date.now()));

    return () => { mounted = false; };
  }, [reservationId]);

  useEffect(() => {
    const interval = setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);
      setReservations(getUserReservations(currentNow));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const activeReservations = reservations.filter(
    (r) => r.status === "aktif" && Number(r.expiresAt) > now
  );
  const historyReservations = reservations.filter(
    (r) => r.status === "kedaluwarsa" || r.status === "dibatalkan"
  );

  const displayedTickets =
    !showAll && reservationId
      ? tickets.filter((t) => String(t.reservationId) === String(reservationId))
      : tickets;

  async function handleCopyCode(kode) {
    try {
      await navigator.clipboard.writeText(kode);
      setCopiedCode(kode);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      setCopiedCode(kode);
      setTimeout(() => setCopiedCode(""), 1800);
    }
  }

  function handleBatalkan(id) {
    const yakin = window.confirm("Batalkan reservasi yang menunggu konfirmasi ini?");
    if (!yakin) return;
    cancelReservation(id);
    setReservations(getUserReservations(Date.now()));
  }

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white print:hidden">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="hidden text-sm font-semibold text-slate-600 hover:text-blue-700 sm:block"
            >
              Beranda
            </Link>
            <Link
              to="/acara"
              className="text-sm font-semibold text-slate-600 hover:text-blue-700"
            >
              Jelajahi Acara
            </Link>
            <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {/* Header Halaman */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end print:hidden">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-[#1F52C7]">
              Tiket &amp; Reservasi Saya
            </p>
            <h1 className="mt-2 text-3xl font-extrabold">
              {activeTab === "tickets" && !showAll && reservationId
                ? "E-Ticket Kamu"
                : "Kumpulan Tiket & Reservasi"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Tunjukkan QR Code di pintu masuk untuk dipindai oleh panitia.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeTab === "tickets" && displayedTickets.length > 0 && (
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-bold text-[#1F52C7] transition hover:bg-blue-50 cursor-pointer"
              >
                Cetak / Simpan PDF
              </button>
            )}
            <Link
              to="/acara"
              className="rounded-xl bg-[#1F52C7] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
            >
              + Jelajahi Acara
            </Link>
          </div>
        </div>

        {/* Banner Sukses setelah Konfirmasi */}
        {justConfirmed && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-800 print:hidden">
            <p className="font-extrabold">
              Reservasi berhasil dikonfirmasi!
            </p>
            <p className="mt-1 text-sm">
              E-Ticket QR Code kamu sudah terbit dan tersimpan di halaman ini.
              Setiap kode hanya berlaku untuk 1 kali check-in.
            </p>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-blue-100 pb-3 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab("tickets")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
              activeTab === "tickets"
                ? "bg-[#1F52C7] text-white"
                : "bg-white text-slate-600 hover:bg-blue-50"
            }`}
          >
            E-Ticket Aktif ({tickets.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
              activeTab === "pending"
                ? "bg-[#1F52C7] text-white"
                : "bg-white text-slate-600 hover:bg-blue-50"
            }`}
          >
            Menunggu Konfirmasi ({activeReservations.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
              activeTab === "history"
                ? "bg-[#1F52C7] text-white"
                : "bg-white text-slate-600 hover:bg-blue-50"
            }`}
          >
            Riwayat ({historyReservations.length})
          </button>
        </div>

        {/* Toggle saat fokus ke 1 reservasi */}
        {activeTab === "tickets" && reservationId && tickets.length > displayedTickets.length && (
          <div className="mt-5 flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm shadow-xs print:hidden">
            <span className="text-slate-600">
              Menampilkan tiket dari reservasi{" "}
              <span className="font-mono font-bold text-[#13294F]">
                {reservationId}
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setShowAll(true);
                navigate("/tiket-saya", { replace: true });
              }}
              className="font-bold text-[#1F52C7] hover:underline cursor-pointer"
            >
              Tampilkan Semua Tiket ({tickets.length})
            </button>
          </div>
        )}

        {/* TAB 1: E-TICKET AKTIF */}
        {activeTab === "tickets" && (
          <section className="mt-6">
            {displayedTickets.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-5xl">🎟️</p>
                <h2 className="mt-4 text-xl font-extrabold">
                  Belum ada E-Ticket terbit
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {activeReservations.length > 0
                    ? `Kamu punya ${activeReservations.length} reservasi yang menunggu konfirmasi.`
                    : "Pesan tiket dari halaman Jelajahi Acara untuk mendapatkan QR Code."}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {activeReservations.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab("pending")}
                      className="rounded-xl bg-[#1F52C7] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer"
                    >
                      Lihat Reservasi Aktif ({activeReservations.length})
                    </button>
                  ) : (
                    <Link
                      to="/acara"
                      className="rounded-xl bg-[#1F52C7] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
                    >
                      Jelajahi Acara
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {displayedTickets.map((tiket) => (
                  <article
                    key={tiket.id}
                    className="overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm break-inside-avoid"
                  >
                    {/* Header gradient kartu tiket */}
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r px-6 py-4 text-white ${
                        tiket.event?.warna || "from-[#1F52C7] to-[#3878E8]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">
                          {tiket.event?.icon || "🎟️"}
                        </span>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                            {tiket.kategoriTiket || "Event Kampus"} • Tiket{" "}
                            {tiket.nomorKursi || 1}/{tiket.totalTiketPesanan || 1}
                          </p>
                          <h2 className="text-lg font-extrabold sm:text-xl">
                            {tiket.event?.nama || "Acara Kampus"}
                          </h2>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3.5 py-1 text-xs font-extrabold tracking-wide ${
                          tiket.status === "terpakai"
                            ? "bg-slate-900/40 text-white"
                            : "bg-emerald-400 text-emerald-950"
                        }`}
                      >
                        {tiket.status === "terpakai"
                          ? "SUDAH CHECK-IN"
                          : "VALID"}
                      </span>
                    </div>

                    {/* Isi tiket: detail kiri + QR kanan */}
                    <div className="grid gap-6 p-6 md:grid-cols-[1fr_240px] md:items-center">
                      <div className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-400">
                              NAMA PESERTA
                            </p>
                            <p className="mt-1 font-bold text-[#13294F]">
                              {tiket.namaPemesan || "-"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-400">
                              EMAIL
                            </p>
                            <p className="mt-1 truncate text-sm font-semibold text-slate-700">
                              {tiket.emailPemesan || "-"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-400">
                              TANGGAL ACARA
                            </p>
                            <p className="mt-1 font-semibold">
                              📅 {tiket.event?.tanggal || "-"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-400">
                              LOKASI
                            </p>
                            <p className="mt-1 font-semibold">
                              📍 {tiket.event?.lokasi || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-dashed border-slate-200 pt-4 text-xs text-slate-500">
                          <span>
                            Harga:{" "}
                            <strong className="text-[#1F52C7]">
                              {formatRupiah(tiket.hargaSatuan)}
                            </strong>
                          </span>
                          <span>
                            Reservasi:{" "}
                            <strong className="font-mono text-slate-700">
                              {tiket.reservationId}
                            </strong>
                          </span>
                          <span>
                            Terbit: {formatDateTime(tiket.issuedAt)}
                          </span>
                        </div>
                      </div>

                      {/* Kolom QR Code */}
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-[#ECF2FB]/60 p-4 text-center">
                        <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
                          <QRCodeSVG
                            value={tiket.kode}
                            size={156}
                            level="M"
                          />
                        </div>

                        <p className="mt-3 font-mono text-sm font-extrabold tracking-wide text-[#13294F]">
                          {tiket.kode}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleCopyCode(tiket.kode)}
                          className="mt-2 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#1F52C7] border border-blue-200 transition hover:bg-blue-50 cursor-pointer print:hidden"
                        >
                          {copiedCode === tiket.kode
                            ? "Kode Tersalin!"
                            : "Salin Kode"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: RESERVASI MENUNGGU KONFIRMASI */}
        {activeTab === "pending" && (
          <section className="mt-6">
            {activeReservations.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-5xl">⏳</p>
                <h2 className="mt-4 text-xl font-extrabold">
                  Tidak ada reservasi yang menunggu konfirmasi
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Semua reservasi aktif yang belum dikonfirmasi akan muncul di
                  sini beserta sisa waktunya.
                </p>
                <Link
                  to="/acara"
                  className="mt-6 inline-block rounded-xl bg-[#1F52C7] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
                >
                  Jelajahi Acara
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {activeReservations.map((item) => {
                  const rem = getRemainingSeconds(item.expiresAt, now);
                  const isUrgent = rem <= 120;
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between gap-5 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-3xl ${
                            item.event?.warna || "from-blue-600 to-indigo-700"
                          }`}
                        >
                          {item.event?.icon || "🎟️"}
                        </div>
                        <div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                              isUrgent
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-50 text-[#1F52C7]"
                            }`}
                          >
                            Menunggu Konfirmasi •{" "}
                            <span className="font-mono">
                              {formatCountdown(rem)}
                            </span>
                          </span>
                          <h3 className="mt-2 text-lg font-extrabold">
                            {item.event?.nama}
                          </h3>
                          <p className="mt-1 text-sm text-slate-500">
                            {item.jumlah} tiket • {formatRupiah(item.total)} •{" "}
                            <span className="font-mono text-xs">{item.id}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 sm:w-48">
                        <Link
                          to={`/reservasi/checkout/${item.id}`}
                          className="rounded-xl bg-[#1F52C7] px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-blue-800"
                        >
                          Lanjutkan Checkout
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleBatalkan(item.id)}
                          className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                        >
                          Batalkan
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: RIWAYAT */}
        {activeTab === "history" && (
          <section className="mt-6">
            {historyReservations.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-5xl">📋</p>
                <h2 className="mt-4 text-xl font-extrabold">
                  Belum ada riwayat kedaluwarsa atau pembatalan
                </h2>
              </div>
            ) : (
              <div className="space-y-4">
                {historyReservations.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          item.status === "kedaluwarsa"
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.status === "kedaluwarsa"
                          ? "Kedaluwarsa (Lewat 10 Menit)"
                          : "Dibatalkan"}
                      </span>
                      <h3 className="mt-2 font-extrabold">
                        {item.event?.nama}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.jumlah} tiket • {formatRupiah(item.total)} •{" "}
                        <span className="font-mono">{item.id}</span>
                      </p>
                    </div>

                    {item.event && (
                      <Link
                        to={`/acara/${item.event.id}`}
                        state={{ event: item.event }}
                        className="rounded-xl border border-blue-200 px-4 py-2 text-center text-sm font-bold text-[#1F52C7] hover:bg-blue-50"
                      >
                        Pesan Ulang
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="mt-12 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100 print:hidden">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}