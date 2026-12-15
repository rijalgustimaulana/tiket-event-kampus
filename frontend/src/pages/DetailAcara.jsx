
import { Link, useLocation, useParams } from "react-router-dom";

export default function DetailAcara() {
  const { id } = useParams();
  const location = useLocation();
  const event = location.state?.event;

  if (!event || String(event.id) !== id) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECF2FB] px-6 text-center">
        <div className="text-6xl">🔍</div>
        <h1 className="mt-5 text-2xl font-extrabold text-[#13294F]">
          Detail acara tidak ditemukan
        </h1>
        <p className="mt-2 text-slate-500">
          Silakan pilih acara kembali dari halaman Jelajahi Acara.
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

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>
          <Link
            to="/acara"
            className="text-sm font-semibold text-slate-600 hover:text-blue-700"
          >
            Kembali ke Acara
          </Link>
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
                komunitas kampus. Acara ini menjadi kesempatan untuk
                menambah wawasan, bertemu orang baru, dan mengembangkan
                pengalamanmu.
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

          <aside className="h-fit rounded-3xl bg-white p-7 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">
              Harga tiket
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#1F52C7]">
              {event.harga}
            </h2>

            <div className="my-6 border-t border-slate-100" />

            <h3 className="font-extrabold">Ringkasan Acara</h3>

            <div className="mt-5 space-y-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Nama acara</span>
                <span className="text-right font-semibold">{event.nama}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Tanggal</span>
                <span className="text-right font-semibold">{event.tanggal}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Lokasi</span>
                <span className="text-right font-semibold">{event.lokasi}</span>
              </div>
            </div>

            <Link
              to={`/reservasi/${event.id}`}
              state={{ event }}
              className="mt-8 block w-full rounded-xl bg-[#1F52C7] px-5 py-4 text-center font-bold text-white transition hover:bg-blue-800"
            >
              Pesan Tiket Sekarang
            </Link>

            <p className="mt-4 text-center text-xs leading-5 text-slate-400">
              Pastikan informasi acara sudah sesuai sebelum melakukan reservasi.
            </p>
          </aside>
        </div>
      </main>

      <footer className="mt-12 bg-[#13294F] px-6 py-7 text-center text-sm text-blue-100">
        © 2026 CampusTix. Sistem Tiket Event Kampus.
      </footer>
    </div>
  );
}
