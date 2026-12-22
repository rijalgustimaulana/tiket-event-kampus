import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const API_URL = "http://127.0.0.1:8000/api/v1";

export default function Pembayaran() {
  const location = useLocation();
  const navigate = useNavigate();

  const [reservasiId] = useState(() => {
    return (
      location.state?.reservasiId ||
      JSON.parse(
        sessionStorage.getItem("campustix_reservation") || "{}"
      ).reservasiId ||
      null
    );
  });

  const [metode, setMetode] = useState("qris");
  const [pembayaran, setPembayaran] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  async function buatPembayaran() {
    if (!reservasiId) {
      setError("ID reservasi tidak ditemukan. Silakan ulangi reservasi.");
      return;
    }

    if (!token) {
      setError("Sesi login tidak ditemukan. Silakan login kembali.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/reservasi/${reservasiId}/pembayaran`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ metode }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal membuat pembayaran.");
      }

      setPembayaran(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function simulasiPembayaran() {
    if (!pembayaran || loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/pembayaran/${pembayaran.id}/simulasi`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Pembayaran gagal diproses.");
      }

      sessionStorage.setItem(
        "campustix_payment_result",
        JSON.stringify(result.data)
      );

      navigate("/eticket", {
        state: {
          tiket: result.data?.tiket || [],
          pembayaran: result.data?.pembayaran,
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const metodePembayaran = [
    {
      id: "qris",
      nama: "QRIS",
      deskripsi: "Pembayaran menggunakan QRIS",
      icon: "▦",
    },
    {
      id: "transfer_bank",
      nama: "Transfer Bank",
      deskripsi: "Transfer melalui rekening bank",
      icon: "🏦",
    },
    {
      id: "e_wallet",
      nama: "E-Wallet",
      deskripsi: "DANA, OVO, dan GoPay",
      icon: "👛",
    },
  ];

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>

          <Link
            to="/acara"
            className="text-sm font-semibold text-slate-600"
          >
            Kembali ke Acara
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-9">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-[#1F52C7]">
              CampusTix Payment
            </p>

            <h1 className="mt-2 text-3xl font-extrabold">
              Pembayaran Tiket
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Pilih metode pembayaran untuk menyelesaikan reservasi.
            </p>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {!pembayaran ? (
            <>
              <div className="mt-8">
                <h2 className="text-lg font-extrabold">
                  Metode Pembayaran
                </h2>

                <div className="mt-4 space-y-3">
                  {metodePembayaran.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMetode(item.id)}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-left transition ${
                        metode === item.id
                          ? "border-[#1F52C7] bg-blue-50 ring-1 ring-[#1F52C7]"
                          : "border-slate-200 hover:border-blue-300"
                      }`}
                    >
                      <span className="text-3xl">{item.icon}</span>

                      <span className="flex-1">
                        <span className="block font-bold">
                          {item.nama}
                        </span>
                        <span className="mt-1 block text-sm text-slate-500">
                          {item.deskripsi}
                        </span>
                      </span>

                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          metode === item.id
                            ? "border-[#1F52C7] bg-[#1F52C7] text-white"
                            : "border-slate-300"
                        }`}
                      >
                        {metode === item.id && "✓"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 rounded-2xl bg-blue-50 p-5">
                <p className="font-bold text-[#1F52C7]">
                  Informasi Pembayaran
                </p>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  CampusTix menggunakan sistem simulasi pembayaran.
                  Tidak ada transaksi uang sungguhan. Status pembayaran
                  akan diperbarui melalui sistem backend.
                </p>
              </div>

              <button
                type="button"
                onClick={buatPembayaran}
                disabled={loading}
                className="mt-8 w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Memproses..." : "Lanjutkan Pembayaran"}
              </button>
            </>
          ) : (
            <>
              <div className="mt-8 rounded-2xl border border-blue-100 p-6">
                <p className="text-sm text-slate-500">
                  Kode Pembayaran
                </p>

                <p className="mt-2 break-all text-xl font-extrabold text-[#1F52C7]">
                  {pembayaran.kode_pembayaran}
                </p>

                <div className="my-5 border-t border-slate-100" />

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Metode</span>
                  <span className="font-bold">
                    {metodePembayaran.find(
                      (item) => item.id === pembayaran.metode
                    )?.nama}
                  </span>
                </div>

                <div className="mt-4 flex justify-between gap-3">
                  <span className="font-bold">Total Tagihan</span>
                  <span className="text-xl font-extrabold text-[#1F52C7]">
                    {new Intl.NumberFormat("id-ID", {
                      style: "currency",
                      currency: "IDR",
                      maximumFractionDigits: 0,
                    }).format(pembayaran.jumlah)}
                  </span>
                </div>

                <div className="mt-5 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
                  Status: Menunggu Pembayaran
                </div>
              </div>

              <button
                type="button"
                onClick={simulasiPembayaran}
                disabled={loading}
                className="mt-8 w-full rounded-xl bg-emerald-600 px-6 py-4 font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading
                  ? "Memproses Pembayaran..."
                  : "Simulasikan Pembayaran Berhasil"}
              </button>

              <button
                type="button"
                onClick={() => setPembayaran(null)}
                disabled={loading}
                className="mt-3 w-full rounded-xl border border-slate-200 px-6 py-3 font-bold text-slate-600 hover:bg-slate-50"
              >
                Kembali Memilih Metode
              </button>
            </>
          )}
        </div>
      </main>

      <footer className="mt-10 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}