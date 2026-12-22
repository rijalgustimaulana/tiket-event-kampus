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

  const [sisaWaktu, setSisaWaktu] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Menyesuaikan format data dari Laravel maupun frontend
  const reservasiId = reservasi?.reservasiId || reservasi?.id;

  const expiresAt =
    reservasi?.expiresAt || reservasi?.expires_at;

  const event = reservasi?.event;

  const kategoriTiket =
    reservasi?.kategoriTiket || reservasi?.kategori_tiket;

  const nama = reservasi?.nama || reservasi?.nama_pemesan;
  const email = reservasi?.email;
  const telepon = reservasi?.telepon || reservasi?.no_hp;

  const jumlah = Number(reservasi?.jumlah) || 1;

  const harga = Number(
    reservasi?.harga ??
    kategoriTiket?.harga ??
    0
  );

  const total = Number(
    reservasi?.total ??
    reservasi?.total_harga ??
    harga * jumlah
  );

  const status = reservasi?.status || "aktif";

  const formatRupiah = (angka) => {
    const nominal = Number(angka) || 0;

    if (nominal === 0) return "Gratis";

    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(nominal);
  };

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    return new Date(tanggal).toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Countdown berdasarkan waktu kedaluwarsa dari server
  useEffect(() => {
    if (!reservasi || !reservasiId || !expiresAt) {
      navigate("/acara", { replace: true });
      return;
    }

    const updateTimer = () => {
      const waktuAkhir = new Date(expiresAt).getTime();

      const sisa = Math.max(
        0,
        Math.ceil((waktuAkhir - Date.now()) / 1000)
      );

      setSisaWaktu(sisa);
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [reservasi, reservasiId, expiresAt, navigate]);

  if (!reservasi || !event) return null;

  const menit = Math.floor(sisaWaktu / 60);
  const detik = sisaWaktu % 60;

  function handleKonfirmasi() {
    setError("");

    if (!reservasiId) {
      setError("ID reservasi tidak ditemukan.");
      return;
    }

    if (sisaWaktu <= 0) {
      setError("Waktu reservasi telah habis. Silakan lakukan reservasi ulang.");
      return;
    }

    setLoading(true);

    navigate("/pembayaran", {
      state: {
        reservasiId,
        reservation: reservasi,
      },
    });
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
              Selesaikan pembayaran sebelum waktu habis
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
            <h2 className="text-lg font-extrabold">
              Detail Acara
            </h2>

            <div className="mt-4 rounded-2xl border border-slate-200 p-5">
              <div
                className={`flex h-32 items-center justify-center rounded-xl bg-gradient-to-br ${
                  event.warna || "from-blue-600 to-indigo-700"
                }`}
              >
                <span className="text-5xl">
                  {event.icon || "🎟️"}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-extrabold">
                {event.nama || event.judul || "Acara CampusTix"}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                📅 {formatTanggal(event.tanggal || event.waktu_mulai)}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                📍 {event.lokasi || "-"}
              </p>
            </div>
          </div>

          {/* DATA PEMESAN */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold">
              Data Pemesan
            </h2>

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

          {/* RINCIAN PESANAN */}
          <div className="mt-8">
            <h2 className="text-lg font-extrabold">
              Rincian Pesanan
            </h2>

            <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 p-5">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Kategori Tiket</span>
                <span className="font-semibold">
                  {kategoriTiket?.nama || "-"}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Harga Tiket</span>
                <span className="font-semibold">
                  {formatRupiah(harga)}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  Jumlah Tiket
                </span>

                <span className="font-bold text-[#1F52C7]">
                  {jumlah} Tiket
                </span>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <div className="flex justify-between gap-3">
                  <span className="font-extrabold">
                    Total Pembayaran
                  </span>

                  <span className="text-lg font-extrabold text-[#1F52C7]">
                    {formatRupiah(total)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="mt-6 rounded-2xl bg-yellow-50 p-5">
            <p className="font-bold text-yellow-800">
              Status: {status === "aktif" ? "Menunggu Pembayaran" : status}
            </p>

            <p className="mt-2 text-sm text-yellow-700">
              Reservasi kamu telah disimpan. Silakan lanjutkan ke
              halaman pembayaran untuk menyelesaikan pemesanan.
              E-Tiket akan diterbitkan setelah pembayaran berhasil.
            </p>
          </div>

          {/* ERROR */}
          {error && (
            <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* BUTTON */}
          <button
            type="button"
            disabled={sisaWaktu === 0 || loading}
            onClick={handleKonfirmasi}
            className="mt-8 w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {loading
              ? "Mengalihkan..."
              : "Lanjutkan ke Pembayaran"}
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