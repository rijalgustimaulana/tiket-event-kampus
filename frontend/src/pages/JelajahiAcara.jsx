
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const events = [
  {
    id: 1,
    nama: "Seminar Teknologi AI 2026",
    kategori: "Seminar",
    tanggal: "20 Desember 2026",
    lokasi: "Auditorium Kampus",
    harga: "Gratis",
    warna: "from-blue-600 to-indigo-700",
    icon: "🤖",
  },
  {
    id: 2,
    nama: "Campus Music Festival",
    kategori: "Musik",
    tanggal: "22 Desember 2026",
    lokasi: "Lapangan Utama Kampus",
    harga: "Rp50.000",
    warna: "from-purple-600 to-pink-600",
    icon: "🎵",
  },
  {
    id: 3,
    nama: "Creative Design Workshop",
    kategori: "Lokakarya",
    tanggal: "25 Desember 2026",
    lokasi: "Gedung Fakultas Teknik",
    harga: "Rp25.000",
    warna: "from-cyan-600 to-blue-700",
    icon: "🎨",
  },
  {
    id: 4,
    nama: "Campus Sport Competition",
    kategori: "Olahraga",
    tanggal: "28 Desember 2026",
    lokasi: "GOR Kampus",
    harga: "Rp15.000",
    warna: "from-orange-500 to-red-600",
    icon: "⚽",
  },
];

export default function JelajahiAcara() {
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const cocokNama = event.nama
        .toLowerCase()
        .includes(search.toLowerCase());

      const cocokKategori =
        kategori === "Semua" || event.kategori === kategori;

      return cocokNama && cocokKategori;
    });
  }, [search, kategori]);

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>

          <div className="flex items-center gap-5">
            <Link to="/" className="text-sm font-semibold text-slate-600 hover:text-blue-700">
              Beranda
            </Link>
            <Link to="/login" className="rounded-xl bg-[#1F52C7] px-5 py-2.5 text-sm font-bold text-white">
              Masuk
            </Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-12">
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
            <option>Semua</option>
            <option>Seminar</option>
            <option>Lokakarya</option>
            <option>Musik</option>
            <option>Olahraga</option>
          </select>
        </div>

        <div className="mt-10 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Daftar Acara</h2>
          <span className="text-sm text-slate-500">
            {filteredEvents.length} acara ditemukan
          </span>
        </div>

        {filteredEvents.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <article
                key={event.id}
                className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-100"
              >
                <div className={`flex h-48 items-center justify-center bg-gradient-to-br ${event.warna}`}>
                  <span className="text-7xl">{event.icon}</span>
                  <span className="absolute" />
                </div>

                <div className="p-6">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1F52C7]">
                    {event.kategori}
                  </span>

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

                    <Link
                      to={`/acara/${event.id}`}
                      state={{ event }}
                      className="rounded-xl bg-[#1F52C7] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
                    >
                      Lihat Detail
                    </Link>
                  </div>
                </div>
              </article>
            ))}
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
