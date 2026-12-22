import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";

function getStoredRole() {
  try {
    const rawUser = localStorage.getItem("user");
    const user = rawUser ? JSON.parse(rawUser) : null;
    const raw =
      user?.role?.name ??
      user?.role ??
      localStorage.getItem("role") ??
      "";
    return String(raw).trim().toLowerCase();
  } catch {
    return String(localStorage.getItem("role") || "").trim().toLowerCase();
  }
}

export default function Home() {
  const token = localStorage.getItem("token");
  const isLoggedIn = Boolean(token);
  const isPanitia = isLoggedIn && getStoredRole() === "panitia";
  const [aktif, setAktif] = useState("beranda");

useEffect(() => {
  const cekPosisi = () => {
    const diBawah =
      window.innerHeight + window.scrollY >= document.body.scrollHeight - 5;
    let posisi = "beranda";
    for (const id of ["acara", "tentang"]) {
      const bagian = document.getElementById(id);
      if (bagian && bagian.getBoundingClientRect().top <= 120) posisi = id;
    }
    setAktif(diBawah ? "tentang" : posisi);
  };

  cekPosisi();
  window.addEventListener("scroll", cekPosisi);
  return () => window.removeEventListener("scroll", cekPosisi);
}, []);

  return (
    <div className="min-h-screen bg-[#ECF2FB] text-[#13294F]">
      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-blue-100 bg-white/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F52C7] text-xl font-bold text-white" />
            <span className="text-xl font-extrabold tracking-tight">
              Campus<span className="text-[#1F52C7]">Tix</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold md:flex">
            {[
              ["beranda", "Beranda"],
              ["acara", "Jelajahi Acara"],
              ["tentang", "Tentang"],
            ].map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className={`border-b-2 pb-1 transition hover:!text-blue-700 ${
                  aktif === id
                    ? "border-[#1F52C7] !text-[#1F52C7]"
                    : "border-transparent !text-slate-600"
                }`}
              >
                {label}
              </a>
            ))}
          </div>

          {isPanitia ? (
            <div className="flex items-center gap-3">
              <Link
                to="/panitia/pilih-event"
                className="rounded-xl bg-[#1F52C7] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                Panel Panitia
              </Link>
              <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
            </div>
          ) : isLoggedIn ? (
            <div className="flex items-center gap-3">
              <Link
                to="/acara"
                className="rounded-xl bg-[#1F52C7] px-5 py-2.5 text-sm font-bold !text-white transition hover:bg-blue-800"
              >
                Jelajahi Acara
              </Link>
              <LogoutButton className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 cursor-pointer" />
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/panitia/pilih-event"
                className="hidden px-3 py-2 text-sm font-semibold text-slate-600 transition hover:text-blue-700 md:block"
              >
                Check-in
              </Link>
              <Link
                to="/login"
                className="hidden px-4 py-2 text-sm font-bold text-[#1F52C7] sm:block"
              >
                Masuk
              </Link>
              <Link
                to="/acara"
                className="rounded-xl px-5 py-2.5 text-sm font-bold !text-white bg-[#1F52C7] transition hover:bg-blue-800"
              >
                Jelajahi Acara
              </Link>
            </div>
          )}
        </nav>
      </header>

      {/* Hero */}
      <main id="beranda">
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-bold text-[#1F52C7]">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              Platform Event Kampus
            </span>

            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Temukan Acara Menarik,
              <span className="text-[#1F52C7]"> Ciptakan Pengalaman Baru.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Jelajahi berbagai kegiatan kampus, pesan tiket dengan mudah,
              dan nikmati pengalaman mengikuti acara tanpa proses yang rumit.
              Semua dalam satu platform.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/acara"
                className="rounded-xl bg-[#1F52C7] px-7 py-3.5 font-bold !text-white shadow-lg shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-800"
              >
                Jelajahi Acara
              </Link>
              {isPanitia ? (
                <Link
                  to="/panitia/pilih-event"
                  className="rounded-xl border border-blue-200 bg-white px-7 py-3.5 font-bold text-[#1F52C7] transition hover:bg-blue-50"
                >
                  Panel Panitia
                </Link>
              ) : !isLoggedIn ? (
                <Link
                  to="/login"
                  className="rounded-xl border border-blue-200 bg-white px-7 py-3.5 font-bold text-[#1F52C7] transition hover:bg-blue-50"
                >
                  Masuk
                </Link>
              ) : null}
            </div>

            <div className="mt-10 flex flex-wrap gap-8">
              <div>
                <p className="text-2xl font-extrabold text-[#1F52C7]">Mudah</p>
                <p className="mt-1 text-sm text-slate-500">Pemesanan tiket</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#1F52C7]">Cepat</p>
                <p className="mt-1 text-sm text-slate-500">Verifikasi QR</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#1F52C7]">Praktis</p>
                <p className="mt-1 text-sm text-slate-500">Akses tiket digital</p>
              </div>
            </div>
          </div>

          {/* Ilustrasi visual */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -right-5 -top-5 h-32 w-32 rounded-full bg-blue-200/70 blur-2xl" />
            <div className="absolute -bottom-5 -left-5 h-40 w-40 rounded-full bg-blue-300/50 blur-2xl" />

            <div className="relative rounded-[2rem] border border-white bg-white p-5 shadow-2xl shadow-blue-200/60">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    CAMPUS EVENT
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold">Acara Pilihan</h3>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  2026
                </span>
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#1F52C7] to-[#3878E8] p-7 text-white">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                  EVENT KAMPUS
                </span>
                <h3 className="mt-5 text-3xl font-extrabold leading-tight">
                  Campus
                  <br />
                  Experience
                </h3>
                <p className="mt-3 text-sm text-blue-100">
                  Satu platform untuk berbagai pengalaman seru.
                </p>
                <div className="mt-7 flex items-center justify-between">
                  <span className="text-xs font-medium text-blue-100">
                    Tiket digital tersedia
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl font-bold text-[#1F52C7]">
                    →
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#ECF2FB] p-4">
                  <div className="text-2xl">🎓</div>
                  <p className="mt-2 text-sm font-bold">Seminar</p>
                  <p className="mt-1 text-xs text-slate-500">Tambah wawasan</p>
                </div>
                <div className="rounded-xl bg-[#ECF2FB] p-4">
                  <div className="text-2xl">🎵</div>
                  <p className="mt-2 text-sm font-bold">Festival</p>
                  <p className="mt-1 text-xs text-slate-500">Nikmati hiburan</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Kategori */}
        <section id="acara" className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="text-center">
              <span className="text-sm font-bold uppercase tracking-widest text-[#1F52C7]">
                Jelajahi
              </span>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Temukan Acara Favoritmu
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-slate-500">
                Berbagai kategori kegiatan tersedia untuk menemani aktivitas
                dan pengalaman kampusmu.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: "🎓",
                  title: "Seminar",
                  desc: "Belajar dan berbagi wawasan.",
                },
                {
                  icon: "💡",
                  title: "Lokakarya",
                  desc: "Kembangkan kemampuan baru.",
                },
                {
                  icon: "🎵",
                  title: "Musik",
                  desc: "Nikmati hiburan bersama.",
                },
                {
                  icon: "⚽",
                  title: "Olahraga",
                  desc: "Aktif dan penuh semangat.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-blue-100 bg-[#ECF2FB]/60 p-7 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-100"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">
                    {item.icon}
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tentang */}
        <section id="tentang" className="py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 md:grid-cols-2">
            <div>
              <span className="text-sm font-bold uppercase tracking-widest text-[#1F52C7]">
                Tentang CampusTix
              </span>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
                Pengalaman Event Kampus dalam Satu Genggaman
              </h2>
            </div>
            <p className="text-base leading-8 text-slate-600">
              CampusTix membantu peserta menemukan acara dan mengakses tiket
              digital. Panitia juga dapat mengelola proses validasi tiket
              menggunakan kode QR sehingga proses masuk acara menjadi lebih
              praktis dan terorganisir.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#13294F] px-6 py-8 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <p className="text-lg font-extrabold">
              Campus<span className="text-blue-300">Tix</span>
            </p>
            <p className="mt-1 text-sm text-blue-100">
              Platform pemesanan tiket event kampus.
            </p>
          </div>
          <p className="text-center text-xs text-blue-200">
            © 2026 CampusTix. Sistem Tiket Event Kampus.
          </p>
        </div>
      </footer>
    </div>
  );
}