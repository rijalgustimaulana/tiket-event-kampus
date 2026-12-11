
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const events = [
  {
    id: 1,
    title: "Seminar Teknologi AI 2026",
    category: "Seminar",
    date: "20 Desember 2026",
    time: "09.00 WIB",
    location: "Auditorium Kampus",
    price: 25000,
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900",
    description:
      "Mengenal perkembangan Artificial Intelligence dan penerapannya di masa depan.",
    popular: true,
  },
  {
    id: 2,
    title: "Workshop Web Development",
    category: "Workshop",
    date: "22 Desember 2026",
    time: "08.00 WIB",
    location: "Laboratorium Komputer",
    price: 15000,
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900",
    description:
      "Belajar membangun website modern menggunakan teknologi web terkini.",
    popular: true,
  },
  {
    id: 3,
    title: "Campus Music Festival",
    category: "Musik",
    date: "25 Desember 2026",
    time: "19.00 WIB",
    location: "Lapangan Utama",
    price: 50000,
    image:
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900",
    description:
      "Nikmati festival musik dan kreativitas mahasiswa bersama komunitas kampus.",
    popular: true,
  },
  {
    id: 4,
    title: "Campus Sport Competition",
    category: "Olahraga",
    date: "28 Desember 2026",
    time: "08.00 WIB",
    location: "GOR Universitas",
    price: 10000,
    image:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900",
    description:
      "Kompetisi olahraga antar mahasiswa untuk menunjukkan semangat sportivitas.",
    popular: false,
  },
  {
    id: 5,
    title: "Creative Design Workshop",
    category: "Workshop",
    date: "30 Desember 2026",
    time: "10.00 WIB",
    location: "Ruang Multimedia",
    price: 20000,
    image:
      "https://images.unsplash.com/photo-1558655146-d09347e92766?w=900",
    description:
      "Mengembangkan kreativitas melalui desain visual dan pengalaman pengguna.",
    popular: false,
  },
  {
    id: 6,
    title: "National Student Conference",
    category: "Seminar",
    date: "5 Januari 2027",
    time: "09.00 WIB",
    location: "Gedung Serbaguna",
    price: 30000,
    image:
      "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=900",
    description:
      "Forum diskusi dan pertukaran gagasan mahasiswa dari berbagai universitas.",
    popular: false,
  },
];

const categories = ["Semua", "Seminar", "Workshop", "Musik", "Olahraga"];

function formatPrice(price) {
  return price === 0
    ? "Gratis"
    : `Rp${new Intl.NumberFormat("id-ID").format(price)}`;
}

function EventList() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchSearch =
        event.title.toLowerCase().includes(search.toLowerCase()) ||
        event.location.toLowerCase().includes(search.toLowerCase());

      const matchCategory =
        category === "Semua" || event.category === category;

      return matchSearch && matchCategory;
    });
  }, [search, category]);

  const popularEvents = events.filter((event) => event.popular);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link to="/peserta/event" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-xl font-bold text-white">
              C
            </div>
            <span className="text-xl font-extrabold tracking-tight">
              Campus<span className="text-blue-700">Tix.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-9 md:flex">
            <Link to="/peserta/event" className="font-semibold text-blue-700">
              Home
            </Link>
            <a href="#events" className="text-sm text-slate-600 hover:text-blue-700">
              Events
            </a>
            <Link to="/peserta/tiket-saya" className="text-sm text-slate-600 hover:text-blue-700">
              Tiket Saya
            </Link>
          </div>

          <Link
            to="/login"
            className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Login
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#102A56]">
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <span className="inline-flex items-center rounded-full border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-sm font-medium text-blue-200">
              ✦ Platform Event Kampus #1
            </span>

            <h1 className="mt-7 max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
              Temukan Event Kampus{" "}
              <span className="text-blue-300">Favoritmu.</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-slate-300">
              Jelajahi berbagai event menarik di kampus, pesan tiket dengan
              mudah, dan jadilah bagian dari pengalaman yang tidak terlupakan.
            </p>

            <a
              href="#events"
              className="mt-9 inline-flex items-center gap-2 rounded-xl bg-blue-500 px-7 py-4 font-semibold text-white shadow-lg shadow-blue-950/20 transition hover:bg-blue-400"
            >
              Jelajahi Event
              <span>→</span>
            </a>

            <div className="mt-12 flex gap-10">
              <div>
                <h3 className="text-2xl font-bold text-white">50+</h3>
                <p className="mt-1 text-sm text-slate-400">Event Kampus</p>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">1.2K+</h3>
                <p className="mt-1 text-sm text-slate-400">Peserta</p>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">20+</h3>
                <p className="mt-1 text-sm text-slate-400">Organisasi</p>
              </div>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <img
              src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000"
              alt="Event kampus"
              className="h-[420px] w-full rounded-3xl object-cover shadow-2xl"
            />
            <div className="absolute -bottom-7 -left-8 rounded-2xl bg-white p-5 shadow-xl">
              <p className="text-sm text-slate-500">Event pilihan minggu ini</p>
              <p className="mt-1 font-bold text-slate-900">
                Seminar Teknologi AI
              </p>
              <p className="mt-1 text-sm text-blue-700">20 Desember 2026</p>
            </div>
          </div>
        </div>
      </section>

      {/* SEARCH */}
      <section id="events" className="mx-auto max-w-7xl px-5 pt-16 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex md:items-center md:gap-4">
          <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
            <span className="text-xl text-slate-400">⌕</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama event atau lokasi..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <button
            onClick={() => {
              setSearch("");
              setCategory("Semua");
            }}
            className="mt-3 w-full rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-200 md:mt-0 md:w-auto"
          >
            Reset Filter
          </button>
        </div>
      </section>

      {/* EVENT LIST */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-blue-700">
              Explore Campus
            </p>
            <h2 className="mt-2 text-3xl font-extrabold">
              Temukan Event Menarik
            </h2>
            <p className="mt-2 text-slate-500">
              Pilih event dan dapatkan tiketmu sekarang.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  category === item
                    ? "bg-blue-700 text-white shadow-md shadow-blue-200"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Menampilkan <strong>{filteredEvents.length}</strong> event
          </p>
          <span className="text-sm text-slate-400">Event terbaru</span>
        </div>

        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((event) => (
            <article
              key={event.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-52 overflow-hidden">
                <img
                  src={event.image}
                  alt={event.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-4 top-4 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm">
                  {event.category}
                </span>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span>▣</span>
                  {event.date}
                </div>

                <h3 className="mt-3 text-lg font-bold transition group-hover:text-blue-700">
                  {event.title}
                </h3>

                <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                  <span>⌖</span>
                  {event.location}
                </p>

                <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
                  {event.description}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">
                  <div>
                    <p className="text-xs text-slate-400">Harga tiket mulai</p>
                    <p className="mt-1 text-lg font-extrabold text-blue-700">
                      {formatPrice(event.price)}
                    </p>
                  </div>

                  <Link
                    to={`/peserta/event/${event.id}`}
                    className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                  >
                    Detail Event →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        {filteredEvents.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
            <div className="text-4xl">⌕</div>
            <h3 className="mt-4 text-xl font-bold">Event tidak ditemukan</h3>
            <p className="mt-2 text-sm text-slate-500">
              Coba gunakan kata kunci atau kategori lainnya.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setCategory("Semua");
              }}
              className="mt-5 font-semibold text-blue-700"
            >
              Tampilkan semua event
            </button>
          </div>
        )}
      </section>

      {/* POPULAR EVENTS */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mb-8">
            <p className="text-sm font-bold uppercase tracking-widest text-blue-700">
              Most Wanted
            </p>
            <h2 className="mt-2 text-3xl font-extrabold">
              Event Populer
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {popularEvents.map((event, index) => (
              <Link
                key={event.id}
                to={`/peserta/event/${event.id}`}
                className="relative h-72 overflow-hidden rounded-2xl"
              >
                <img
                  src={event.image}
                  alt={event.title}
                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07172F] via-transparent to-transparent" />
                <div className="absolute bottom-0 p-6 text-white">
                  <span className="text-sm text-blue-200">
                    EVENT POPULER #{index + 1}
                  </span>
                  <h3 className="mt-2 text-xl font-bold">{event.title}</h3>
                  <p className="mt-1 text-sm text-slate-200">{event.date}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#102A56] px-5 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">
          <div>
            <h2 className="text-2xl font-extrabold">
              Campus<span className="text-blue-300">Tix.</span>
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-7 text-slate-300">
              Platform pemesanan tiket event kampus. Temukan pengalaman
              baru bersama komunitas mahasiswa.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Navigasi</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-slate-300">
              <a href="#events" className="hover:text-white">Events</a>
              <Link to="/login" className="hover:text-white">Login</Link>
              <Link to="/register" className="hover:text-white">Register</Link>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-slate-400">
          © 2026 CampusTix. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default EventList;
