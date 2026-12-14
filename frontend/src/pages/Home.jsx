import { Link } from "react-router-dom";

export default function Home() {
    const token = localStorage.getItem("token");
    const rawRole = localStorage.getItem("role") || "";
    const isPanitia =
        Boolean(token) && rawRole.trim().toLowerCase() === "panitia";

    return (
        <div className="min-h-screen w-full bg-linear-to-b from-blue-50 via-white to-slate-100 flex flex-col justify-between px-4 sm:px-6 py-6 text-slate-900">
            <header className="max-w-6xl w-full mx-auto flex items-center justify-between bg-white/85 backdrop-blur-md border border-slate-200/80 rounded-2xl px-5 py-3.5 shadow-xs">
                <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center">
                        TE
                    </span>
                    <span className="text-sm font-extrabold tracking-wide text-blue-700 uppercase">
                        Tiket Event Kampus
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    {isPanitia ? (
                        <Link
                            to="/panitia/pilih-event"
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white! text-sm font-semibold shadow-xs transition no-underline"
                        >
                            Panel Panitia
                        </Link>
                    ) : (
                        <Link
                            to="/login"
                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white! text-sm font-semibold shadow-xs transition no-underline"
                        >
                            Login
                        </Link>
                    )}
                </div>
            </header>

            <main className="max-w-6xl w-full mx-auto my-auto py-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                    <div className="lg:col-span-7 text-center lg:text-left">
                        <span className="inline-block px-3.5 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold mb-4">
                            Portal Event &amp; E-Ticket Kampus
                        </span>

                        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
                            Kelola &amp; Validasi Tiket Event Kampus Lebih Cepat
                        </h1>

                        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                            Temukan dan simpan tiket event kampusmu dalam satu
                            tempat, atau masuk sebagai panitia untuk memindai
                            tiket peserta dengan praktis di pintu masuk.
                        </p>

                        <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                            <Link
                                to="/login"
                                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white! font-semibold shadow-sm transition no-underline"
                            >
                                Masuk ke Akun
                            </Link>

                            <Link
                                to="/register"
                                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800! font-semibold border border-slate-300 shadow-2xs transition no-underline"
                            >
                                Daftar Akun
                            </Link>

                            <Link
                                to="/panitia/pilih-event"
                                className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white! font-semibold shadow-sm transition no-underline"
                            >
                                Mulai Scan Panitia
                            </Link>
                        </div>
                    </div>

                    <div className="lg:col-span-5">
                        <div className="bg-white rounded-3xl p-7 border border-slate-200/90 shadow-lg shadow-slate-200/60 space-y-5">
                            <div className="rounded-2xl bg-linear-to-br from-blue-600 to-indigo-700 p-5 text-white">
                                <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
                                    Satu Platform Kampus
                                </p>
                                <h2 className="text-xl font-bold mt-1">
                                    Praktis untuk Peserta &amp; Panitia
                                </h2>
                                <p className="text-sm text-blue-100/90 mt-1.5 leading-relaxed">
                                    Dari pendaftaran event hingga pemeriksaan
                                    tiket di lokasi acara berjalan lebih tertib
                                    dan terstruktur.
                                </p>
                            </div>

                            <div className="space-y-3">
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                                    <p className="text-sm font-bold text-slate-900">
                                        E-Ticket Siap Pakai
                                    </p>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                        Peserta dapat melihat daftar event dan
                                        tiket aktif langsung dari dashboard
                                        akun.
                                    </p>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                                    <p className="text-sm font-bold text-slate-900">
                                        Check-In QR &amp; Input Manual
                                    </p>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                        Panitia memilih event yang dijaga dan
                                        memverifikasi tiket peserta dengan
                                        cepat.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <footer className="max-w-6xl w-full mx-auto text-center text-xs text-slate-500 pt-2">
                Sistem Tiket Event Kampus
            </footer>
        </div>
    );
}
