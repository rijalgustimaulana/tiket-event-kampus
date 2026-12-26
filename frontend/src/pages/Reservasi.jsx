import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";

const API_URL = "http://127.0.0.1:8000/api/v1";

function formatRupiah(harga) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(harga) || 0);
}

function formatTanggal(tanggal) {
  if (!tanggal) return "-";

  return new Date(tanggal).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatCountdown(seconds) {
  const menit = Math.floor(seconds / 60);
  const detik = seconds % 60;

  return `${String(menit).padStart(2, "0")}:${String(detik).padStart(2, "0")}`;
}

function getRemainingSeconds(expiresAt, now) {
  if (!expiresAt) return 0;

  const waktuAkhir = new Date(expiresAt).getTime();

  if (Number.isNaN(waktuAkhir)) return 0;

  return Math.max(0, Math.floor((waktuAkhir - now) / 1000));
}

function getTampilan(event) {
  const kategori = event?.kategori_event?.nama;

  const tampilan = {
    Seminar: { warna: "from-blue-600 to-indigo-700", icon: "🎓" },
    Konser: { warna: "from-purple-600 to-pink-600", icon: "🎵" },
    Musik: { warna: "from-purple-600 to-pink-600", icon: "🎵" },
    Lokakarya: { warna: "from-cyan-600 to-blue-700", icon: "🎨" },
    Olahraga: { warna: "from-orange-500 to-red-600", icon: "⚽" },
  };

  return (
    tampilan[kategori] || {
      warna: "from-blue-600 to-indigo-700",
      icon: "🎫",
    }
  );
}

async function getResponseData(response) {
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const pesan =
      result.message ||
      result.errors?.kategori_tiket_id?.[0] ||
      result.errors?.jumlah?.[0] ||
      "Terjadi kesalahan pada server.";

    throw new Error(pesan);
  }

  return result;
}

function getArrayData(result) {
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.data)) return result.data.data;
  if (Array.isArray(result)) return result;

  return [];
}

export default function Reservasi() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  const [event, setEvent] = useState(location.state?.event || null);
  const [kategoriTiket, setKategoriTiket] = useState(
    location.state?.kategoriTiket || null
  );

  const [jumlah, setJumlah] = useState("1");
  const [activeReservation, setActiveReservation] = useState(null);

  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Mengambil detail acara, kategori tiket, dan reservasi aktif
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setErrorMsg("");

        if (!token) {
          navigate("/login", {
            replace: true,
            state: { from: location.pathname },
          });
          return;
        }

        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        };

        let dataEvent = location.state?.event;
        let selectedTicket = location.state?.kategoriTiket;

        // Ambil detail acara jika halaman dibuka langsung
        if (!dataEvent || String(dataEvent.id) !== String(id)) {
          const responseEvent = await fetch(`${API_URL}/event/${id}`, {
            headers,
          });

          const resultEvent = await getResponseData(responseEvent);
          dataEvent = resultEvent.data || resultEvent;
        }

        // Ambil kategori tiket
        let daftarTiket = Array.isArray(dataEvent.kategori_tiket)
          ? dataEvent.kategori_tiket
          : [];

        if (daftarTiket.length === 0) {
          const responseTiket = await fetch(
            `${API_URL}/event/${id}/kategori-tiket`,
            { headers }
          );

          const resultTiket = await getResponseData(responseTiket);
          daftarTiket = getArrayData(resultTiket);
        }

        // Pastikan kategori tiket yang dipilih sesuai dengan event
        if (
          !selectedTicket ||
          !daftarTiket.some(
            (item) => String(item.id) === String(selectedTicket.id)
          )
        ) {
          selectedTicket =
            daftarTiket.find(
              (item) => Number(item.sisa_kuota ?? item.kuota) > 0
            ) ||
            daftarTiket[0] ||
            null;
        }

        // Ambil daftar reservasi milik pengguna
        const responseReservasi = await fetch(`${API_URL}/reservasi`, {
          headers,
        });

        const resultReservasi = await getResponseData(responseReservasi);
        const daftarReservasi = getArrayData(resultReservasi);

        // Cari reservasi aktif untuk event yang sedang dipilih
        const reservasiAktif = daftarReservasi.find((item) => {
          const eventId = item.event_id || item.event?.id;

          return (
            String(eventId) === String(id) &&
            item.status === "aktif" &&
            getRemainingSeconds(item.expires_at, Date.now()) > 0
          );
        });

        if (!isMounted) return;

        setEvent(dataEvent);
        setKategoriTiket(selectedTicket);
        setActiveReservation(reservasiAktif || null);
      } catch (error) {
        if (isMounted) {
          setErrorMsg(
            error.message || "Terjadi kesalahan saat mengambil data."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [id, token, navigate, location.pathname, location.state]);

  // Timer reservasi
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ECF2FB]">
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <p className="font-bold text-[#1F52C7]">
            Memuat data reservasi...
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Mohon tunggu sebentar.
          </p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">🔍</div>

        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Data acara tidak ditemukan
        </h1>

        <p className="mt-2 text-slate-500">
          {errorMsg || "Silakan pilih acara kembali."}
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

  const tampilan = getTampilan(event);

  const harga = Number(kategoriTiket?.harga) || 0;
  const sisaKuotaTiket = Number(
    kategoriTiket?.sisa_kuota ?? kategoriTiket?.kuota ?? 0
  );

  // Maksimal 2 tiket per akun dan tidak melebihi kuota kategori
  const maxSelectable = Math.min(2, sisaKuotaTiket);

  const qty = Math.min(
    Math.max(1, Number(jumlah) || 1),
    Math.max(1, maxSelectable)
  );

  const total = harga * qty;

  const remSeconds = activeReservation
    ? getRemainingSeconds(activeReservation.expires_at, now)
    : 0;

  // Membuat reservasi melalui Laravel API
  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!kategoriTiket?.id) {
      setErrorMsg("Silakan pilih kategori tiket terlebih dahulu.");
      return;
    }

    if (sisaKuotaTiket <= 0) {
      setErrorMsg("Maaf, kategori tiket ini sudah habis.");
      return;
    }

    if (qty < 1 || qty > 2) {
      setErrorMsg("Jumlah tiket maksimal 2 tiket per akun.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_URL}/event/${id}/reservasi`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kategori_tiket_id: kategoriTiket.id,
          jumlah: qty,
        }),
      });

      const result = await getResponseData(response);

      const dataReservasi = result.data?.reservasi || result.data;

      if (!dataReservasi?.id) {
        throw new Error(
          "Respons reservasi tidak memiliki ID. Periksa respons dari Laravel."
        );
      }

      // Siapkan data untuk halaman konfirmasi
      const jumlahTiket = Number(dataReservasi.jumlah ?? qty);
      const hargaTiket = Number(kategoriTiket.harga) || 0;

      const reservation = {
        ...dataReservasi,
        reservasiId: dataReservasi.id,
        event: dataReservasi.event || event,
        kategoriTiket:
          dataReservasi.kategori_tiket ||
          dataReservasi.kategoriTiket ||
          kategoriTiket,
        harga: hargaTiket,
        jumlah: jumlahTiket,
        total: hargaTiket * jumlahTiket,
        expiresAt: dataReservasi.expires_at,
      };

      // Lanjut ke halaman konfirmasi
      navigate("/reservasi/konfirmasi", {
        state: {
          reservation,
        },
      });
    } catch (error) {
      setErrorMsg(error.message || "Reservasi gagal dibuat.");
    } finally {
      setSubmitting(false);
    }
  }

  // Data reservasi aktif untuk halaman konfirmasi
  const activeReservationData = activeReservation
    ? {
        ...activeReservation,
        reservasiId: activeReservation.id,
        event: activeReservation.event || event,
        kategoriTiket:
          activeReservation.kategori_tiket ||
          activeReservation.kategoriTiket ||
          kategoriTiket,
        harga: Number(
          activeReservation.kategori_tiket?.harga ??
            activeReservation.kategoriTiket?.harga ??
            kategoriTiket?.harga ??
            0
        ),
        jumlah: Number(activeReservation.jumlah || 1),
        expiresAt: activeReservation.expires_at,
      }
    : null;

  if (activeReservationData) {
    activeReservationData.total =
      activeReservationData.harga * activeReservationData.jumlah;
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
          Periksa kategori dan jumlah tiket sebelum membuat reservasi.
          Maksimal 2 tiket per akun per event.
        </p>

        {errorMsg && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Reservasi aktif */}
        {activeReservationData && remSeconds > 0 ? (
          <div className="mt-10 rounded-3xl border border-blue-200 bg-white p-8 shadow-sm">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-amber-800">
              Reservasi Aktif Berjalan • Sisa waktu{" "}
              <span className="font-mono">
                {formatCountdown(remSeconds)}
              </span>
            </span>

            <h2 className="mt-4 text-2xl font-extrabold">
              Kamu sudah memiliki reservasi untuk {event.judul}
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Timer berjalan berdasarkan waktu reservasi yang tersimpan di
              server dan tidak dimulai ulang.
            </p>

            <div className="mt-6 grid gap-3 rounded-2xl bg-[#ECF2FB] p-5 text-sm sm:grid-cols-2">
              <p>
                <strong>Kode Reservasi:</strong>{" "}
                <span className="font-mono">
                  {activeReservation.id}
                </span>
              </p>

              <p>
                <strong>Jumlah Tiket:</strong>{" "}
                {activeReservation.jumlah} tiket
              </p>

              <p>
                <strong>Kategori:</strong>{" "}
                {activeReservationData.kategoriTiket?.nama || "-"}
              </p>

              <p>
                <strong>Status:</strong> Menunggu pembayaran
              </p>
            </div>

            <div className="mt-7">
              <Link
                to="/reservasi/konfirmasi"
                state={{
                  reservation: activeReservationData,
                }}
                className="inline-block rounded-xl bg-[#1F52C7] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Lanjutkan Konfirmasi
              </Link>
            </div>
          </div>
        ) : !kategoriTiket || sisaKuotaTiket <= 0 ? (
          <div className="mt-10 rounded-3xl border border-rose-200 bg-white p-8 shadow-sm">
            <h2 className="text-2xl font-extrabold">
              Tiket Tidak Tersedia
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Kategori tiket yang dipilih sudah habis atau belum tersedia.
            </p>

            <Link
              to={`/acara/${event.id}`}
              state={{ event }}
              className="mt-6 inline-block rounded-xl bg-[#1F52C7] px-6 py-3 text-sm font-bold text-white hover:bg-blue-800"
            >
              Pilih Kategori Tiket Lain
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl bg-white p-7 shadow-sm sm:p-9"
            >
              <h2 className="text-xl font-extrabold">
                Data Reservasi
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Reservasi akan dikaitkan dengan akun yang sedang login.
                Pastikan kategori dan jumlah tiket sudah benar.
              </p>

              <div className="mt-7 rounded-2xl bg-[#ECF2FB] p-5">
                <p className="text-xs font-semibold text-slate-500">
                  KATEGORI TIKET DIPILIH
                </p>

                <p className="mt-2 text-lg font-extrabold">
                  {kategoriTiket.nama}
                </p>

                <p className="mt-1 text-sm font-bold text-[#1F52C7]">
                  {formatRupiah(harga)}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Sisa kuota: {sisaKuotaTiket} tiket
                </p>
              </div>

              <div className="mt-7">
                <label className="mb-2 block text-sm font-bold">
                  Jumlah Tiket
                </label>

                <select
                  value={String(qty)}
                  onChange={(e) => setJumlah(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                >
                  <option value="1">1 Tiket</option>

                  {maxSelectable >= 2 && (
                    <option value="2">2 Tiket</option>
                  )}
                </select>

                <p className="mt-2 text-xs text-slate-400">
                  Maksimal 2 tiket per akun untuk setiap acara.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-8 w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "Memproses Reservasi..."
                  : "Buat Reservasi"}
              </button>
            </form>

            <aside className="h-fit rounded-3xl bg-white p-7 shadow-sm">
              <h2 className="text-xl font-extrabold">
                Ringkasan Pesanan
              </h2>

              <div
                className={`mt-6 flex h-36 items-center justify-center rounded-2xl bg-gradient-to-br ${tampilan.warna}`}
              >
                <span className="text-6xl">{tampilan.icon}</span>
              </div>

              <h3 className="mt-5 text-lg font-extrabold">
                {event.judul}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                📅 {formatTanggal(event.waktu_mulai)}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                📍 {event.lokasi}
              </p>

              <div className="my-6 border-t border-slate-100" />

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">Kategori tiket</span>
                <span className="text-right font-bold">
                  {kategoriTiket.nama}
                </span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-slate-500">Harga tiket</span>
                <span className="font-bold">
                  {formatRupiah(harga)}
                </span>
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

              <p className="mt-5 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-700">
                Setelah reservasi berhasil, waktu pembayaran akan mengikuti
                batas waktu yang ditentukan oleh server.
              </p>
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
