import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import LogoutButton from "../components/LogoutButton";

const SELECTED_EVENT_KEY = "panitia_selected_event";

const FALLBACK_EVENT = {
  id: 1,
  judul: "Campus Music Fest 2026 (Mode Uji Lokal)",
  lokasi: "Auditorium Utama Kampus",
  waktu_mulai: "2026-12-20 18:00:00",
  status: "terbit",
};

export default function PilihEvent() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    api.get("/event")
      .then((res) => {
        const json = res.data;
        const list = Array.isArray(json) ? json : json.data ?? [];
        if (mounted) setEvents(list);
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.message || "Gagal memuat daftar event");
          setEvents([]);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const handleSelect = (event) => {
    localStorage.setItem(SELECTED_EVENT_KEY, JSON.stringify(event));
    sessionStorage.setItem(SELECTED_EVENT_KEY, JSON.stringify(event));
    navigate("/panitia/scan");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-600 font-medium">Memuat daftar event panitia...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Pilih Event yang Dijaga</h1>
            <p className="text-sm text-slate-600 mt-1">
              Pilih acara aktif untuk mulai memindai QR Code tiket peserta.
            </p>
          </div>
          <LogoutButton />
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {events.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center shadow-xs">
            <p className="text-slate-800 font-semibold text-lg">
              Belum ada event aktif dari server
            </p>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Endpoint katalog event (Job 2) belum mengembalikan data. Gunakan event seeder ID 1 di bawah ini untuk langsung menguji halaman QR Scanner.
            </p>
            <button
              onClick={() => handleSelect(FALLBACK_EVENT)}
              className="mt-5 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition cursor-pointer"
            >
              Uji Scan dengan {FALLBACK_EVENT.judul}
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div>
                  <h2 className="font-semibold text-lg text-slate-900">
                    {ev.judul ?? ev.title}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {ev.lokasi ?? ev.location}
                  </p>
                </div>
                <button
                  onClick={() => handleSelect(ev)}
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition cursor-pointer"
                >
                  Pilih &amp; Scan
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}