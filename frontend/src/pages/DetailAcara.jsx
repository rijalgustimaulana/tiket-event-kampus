import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";
import {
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
  const kategori = event?.kategori_event?.nama || "Lainnya";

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
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatJam(tanggal) {
  if (!tanggal) return "-";

  return new Date(tanggal).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRupiah(harga) {
  const nominal = Number(harga) || 0;

  if (nominal === 0) return "Gratis";

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nominal);
}

export default function DetailAcara() {
  const { id } = useParams();
  const location = useLocation();

  const [event, setEvent] = useState(location.state?.event || null);
  const [kategoriTiket, setKategoriTiket] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [now, setNow] = useState(() => Date.now());

  const isLoggedIn = Boolean(localStorage.getItem("token"));
  const isPanitia = isLoggedIn && getStoredRole() === "panitia";

  const summary = isLoggedIn
    ? getUserCollectionSummary(now)
    : null;

  const tampilan = getTampilan(event);

  // Mengambil detail acara dan kategori tiket dari Laravel
  useEffect(() => {
    let isMounted = true;

    const fetchDetailAcara = async () => {
      try {
        setLoading(true);
        setError("");

        let dataEvent = location.state?.event;

        // Jika halaman dibuka langsung, ambil detail dari API
        if (!dataEvent || String(dataEvent.id) !== String(id)) {
          const response = await fetch(`${API_URL}/event/${id}`);

          if (!response.ok) {
            throw new Error("Detail acara tidak ditemukan.");
          }

          const result = await response.json();
          dataEvent = result.data || result;
        }

        if (!dataEvent || String(dataEvent.id) !== String(id)) {
          throw new Error("Data acara tidak valid.");
        }

        // Jika kategori tiket belum tersedia, ambil dari endpoint kategori tiket
        let daftarTiket = dataEvent.kategori_tiket || [];

        if (!Array.isArray(daftarTiket) || daftarTiket.length === 0) {
          const responseTiket = await fetch(
            `${API_URL}/event/${id}/kategori-tiket`
          );

          if (!responseTiket.ok) {
            throw new Error("Gagal mengambil kategori tiket.");
          }

          const resultTiket = await responseTiket.json();
          daftarTiket = resultTiket.data || [];
        }

        if (!isMounted) return;

        setEvent(dataEvent);
        setKategoriTiket(daftarTiket);

        // Pilih kategori tiket pertama yang masih tersedia
        const tiketTersedia = daftarTiket.find(
          (tiket) => Number(tiket.sisa_kuota ?? tiket.kuota) > 0
        );

        setSelectedTicket(tiketTersedia || daftarTiket[0] || null);
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Terjadi kesalahan saat mengambil detail acara."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDetailAcara();

    return () => {
      isMounted = false;
    };
  }, [id, location.state]);

  // Timer untuk memperbarui informasi koleksi tiket
  useEffect(() => {
    if (!isLoggedIn) return;

    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [isLoggedIn]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ECF2FB] px-6">
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-bold text-[#1F52C7]">
            Memuat detail acara...
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Mohon tunggu sebentar.
          </p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">🔍</div>

        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Detail acara tidak ditemukan
        </h1>

        <p className="mt-2 text-slate-500">
          {error || "Silakan pilih acara kembali dari halaman Jelajahi Acara."}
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

  const namaAcara = event.judul || "Acara CampusTix";
  const namaKategori = event.kategori_event?.nama || "Lainnya";

  const semuaHabis =
    kategoriTiket.length === 0 ||
    kategoriTiket.every(
      (tiket) => Number(tiket.sisa_kuota ?? tiket.kuota) <= 0
    );

  const hargaTermurah =
    kategoriTiket.length > 0
      ? Math.min(...kategoriTiket.map((tiket) => Number(tiket.harga) || 0))
      : null;

  const tiketDipilihHabis =
    !selectedTicket ||
    Number(selectedTicket.sisa_kuota ?? selectedTicket.kuota) <= 0;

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
              className={`flex h-64 items-center justify-center bg-gradient-to-br ${tampilan.warna}`}
            >
              <span className="text-8xl">{tampilan.icon}</span>
            </div>

            <div className="p-7 sm:p-9">
              <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-[#1F52C7]">
                {namaKategori}
              </span>

              <h1 className="mt-5 text-3xl font-extrabold sm:text-4xl">
                {namaAcara}
              </h1>

              <p className="mt-5 leading-8 text-slate-600">
                {event.deskripsi ||
                  `Ikuti ${namaAcara} dan dapatkan pengalaman menarik bersama komunitas kampus. Acara ini menjadi kesempatan untuk menambah wawasan, bertemu orang baru, dan mengembangkan pengalamanmu.`}
              </p>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <h2 className="text-lg font-extrabold">
                  Informasi Acara
                </h2>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      TANGGAL
                    </p>
                    <p className="mt-2 font-bold">
                      📅 {formatTanggal(event.waktu_mulai)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      WAKTU
                    </p>
                    <p className="mt-2 font-bold">
                      🕒 {formatJam(event.waktu_mulai)} WIB
                      {event.waktu_selesai
                        ? ` - ${formatJam(event.waktu_selesai)} WIB`
                        : ""}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      LOKASI
                    </p>
                    <p className="mt-2 font-bold">
                      📍 {event.lokasi || "-"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#ECF2FB] p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      KATEGORI
                    </p>
                    <p className="mt-2 font-bold">
                      {namaKategori}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <aside className="h-fit space-y-5">
            <div className="rounded-3xl bg-white p-7 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">
                Harga tiket mulai dari
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-[#1F52C7]">
                {hargaTermurah === null
                  ? "Belum tersedia"
                  : formatRupiah(hargaTermurah)}
              </h2>

              <div className="my-6 border-t border-slate-100" />

              <h3 className="font-extrabold">
                Pilih Kategori Tiket
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Pilih jenis tiket yang ingin kamu pesan.
              </p>

              {kategoriTiket.length > 0 ? (
                <div className="mt-5 space-y-3">
                  {kategoriTiket.map((tiket) => {
                    const sisaKuota = Number(
                      tiket.sisa_kuota ?? tiket.kuota
                    );

                    const habis = sisaKuota <= 0;
                    const dipilih =
                      String(selectedTicket?.id) === String(tiket.id);

                    return (
                      <button
                        key={tiket.id}
                        type="button"
                        disabled={habis}
                        onClick={() => setSelectedTicket(tiket)}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          dipilih
                            ? "border-[#1F52C7] bg-blue-50 ring-2 ring-blue-100"
                            : "border-slate-200 bg-white hover:border-blue-300"
                        } ${
                          habis
                            ? "cursor-not-allowed opacity-50"
                            : "cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="font-extrabold">
                              {tiket.nama}
                            </p>

                            <p className="mt-1 text-sm font-bold text-[#1F52C7]">
                              {formatRupiah(tiket.harga)}
                            </p>
                          </div>

                          <div className="text-right">
                            {habis ? (
                              <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-600">
                                Habis
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-500">
                                Sisa {sisaKuota}
                              </span>
                            )}

                            {dipilih && !habis && (
                              <p className="mt-2 text-xs font-bold text-[#1F52C7]">
                                ✓ Dipilih
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  Kategori tiket belum tersedia untuk acara ini.
                </div>
              )}

              <div className="my-6 border-t border-slate-100" />

              <h3 className="font-extrabold">Ringkasan Acara</h3>

              <div className="mt-5 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Nama acara</span>
                  <span className="text-right font-semibold">
                    {namaAcara}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Tanggal</span>
                  <span className="text-right font-semibold">
                    {formatTanggal(event.waktu_mulai)}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Lokasi</span>
                  <span className="text-right font-semibold">
                    {event.lokasi || "-"}
                  </span>
                </div>

                {selectedTicket && (
                  <>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Kategori tiket</span>
                      <span className="text-right font-semibold">
                        {selectedTicket.nama}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Harga</span>
                      <span className="text-right font-bold text-[#1F52C7]">
                        {formatRupiah(selectedTicket.harga)}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {semuaHabis ? (
                <div className="mt-7 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center">
                  <p className="text-sm font-bold text-rose-700">
                    Tiket acara ini sudah habis atau belum tersedia.
                  </p>
                </div>
              ) : (
                <Link
                  to={
                    isLoggedIn
                      ? `/reservasi/${event.id}`
                      : "/login"
                  }
                  state={{
                    event,
                    kategoriTiket: selectedTicket,
                  }}
                  className={`mt-8 block w-full rounded-xl px-5 py-4 text-center font-bold text-white transition ${
                    tiketDipilihHabis
                      ? "pointer-events-none bg-slate-400"
                      : "bg-[#1F52C7] hover:bg-blue-800"
                  }`}
                  aria-disabled={tiketDipilihHabis}
                  onClick={(e) => {
                    if (tiketDipilihHabis) e.preventDefault();
                  }}
                >
                  {isLoggedIn
                    ? "Pesan Tiket Sekarang"
                    : "Masuk untuk Memesan"}
                </Link>
              )}

              <p className="mt-4 text-center text-xs leading-5 text-slate-400">
                Pastikan kategori tiket yang dipilih sudah sesuai sebelum
                melanjutkan reservasi.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <footer className="mt-12 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}