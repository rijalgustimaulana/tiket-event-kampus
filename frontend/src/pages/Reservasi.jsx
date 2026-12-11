
import { useState } from "react";
import { Link, useLocation, useParams, useNavigate } from "react-router-dom";

export default function Reservasi() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const event = location.state?.event;

  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [telepon, setTelepon] = useState("");
  const [jumlah, setJumlah] = useState("1");
  const [berhasil, setBerhasil] = useState(false);

  const harga = event?.harga === "Gratis"
    ? 0
    : Number(event?.harga?.replace(/[^\d]/g, "") || 0);

  const total = harga * Number(jumlah);

  function handleSubmit(e) {
  e.preventDefault();

  const reservation = {
    event: event,
    nama: nama,
    email: email,
    telepon: telepon,
    jumlah: Number(jumlah),
    total: Number(total),
    expiresAt: Date.now() + 10 * 60 * 1000,
  };

  sessionStorage.setItem(
    "campustix_reservation",
    JSON.stringify(reservation)
  );

  navigate("/reservasi/konfirmasi", {
    state: { reservation },
  });


  navigate("/reservasi/konfirmasi", {
    state: { reservation },
  });
}

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      <header className="border-b border-blue-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="text-xl font-extrabold">
            Campus<span className="text-[#1F52C7]">Tix</span>
          </Link>
          <Link to="/acara" className="text-sm font-semibold text-slate-600">
            Kembali ke Acara
          </Link>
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
          Isi informasi peserta untuk melanjutkan pemesanan tiket.
        </p>

        {berhasil ? (
          <div className="mt-10 rounded-3xl border border-blue-100 bg-white p-8 shadow-sm">
            <div className="text-5xl">✅</div>
            <h2 className="mt-5 text-2xl font-extrabold">
              Data Reservasi Berhasil Diisi!
            </h2>
            <p className="mt-3 text-slate-500">
              Data peserta sudah siap untuk tahap konfirmasi reservasi.
            </p>

            <div className="mt-6 space-y-3 rounded-2xl bg-[#ECF2FB] p-5 text-sm">
              <p><strong>Nama:</strong> {nama}</p>
              <p><strong>Email:</strong> {email}</p>
              <p><strong>Nomor HP:</strong> {telepon}</p>
              <p><strong>Acara:</strong> {event.nama}</p>
              <p><strong>Jumlah Tiket:</strong> {jumlah}</p>
              <p><strong>Total:</strong> {total === 0 ? "Gratis" : `Rp${total.toLocaleString("id-ID")}`}</p>
            </div>

            <button
              type="button"
              onClick={() => setBerhasil(false)}
              className="mt-6 rounded-xl border border-blue-200 px-5 py-3 font-bold text-[#1F52C7] hover:bg-blue-50"
            >
              Ubah Data Reservasi
            </button>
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
              </p>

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
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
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
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold">
                    Jumlah Tiket
                  </label>
                  <select
                    value={jumlah}
                    onChange={(e) => setJumlah(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-blue-500"
                  >
                    <option value="1">1 Tiket</option>
                    <option value="2">2 Tiket</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="mt-8 w-full rounded-xl bg-[#1F52C7] px-6 py-4 font-bold text-white transition hover:bg-blue-800"
              >
                Lanjutkan Reservasi
              </button>
            </form>

            <aside className="h-fit rounded-3xl bg-white p-7 shadow-sm">
              <h2 className="text-xl font-extrabold">Ringkasan Pesanan</h2>

              <div className={`mt-6 flex h-36 items-center justify-center rounded-2xl bg-gradient-to-br ${event.warna}`}>
                <span className="text-6xl">{event.icon}</span>
              </div>

              <h3 className="mt-5 text-lg font-extrabold">{event.nama}</h3>
              <p className="mt-2 text-sm text-slate-500">
                📅 {event.tanggal}
              </p>
              <p className="mt-2 text-sm text-slate-500">
                📍 {event.lokasi}
              </p>

              <div className="my-6 border-t border-slate-100" />

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Harga tiket</span>
                <span className="font-bold">
                  {harga === 0 ? "Gratis" : `Rp${harga.toLocaleString("id-ID")}`}
                </span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-slate-500">Jumlah tiket</span>
                <span className="font-bold">{jumlah}</span>
              </div>

              <div className="my-6 border-t border-slate-100" />

              <div className="flex justify-between gap-3">
                <span className="font-bold">Total Pembayaran</span>
                <span className="text-lg font-extrabold text-[#1F52C7]">
                  {total === 0 ? "Gratis" : `Rp${total.toLocaleString("id-ID")}`}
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
