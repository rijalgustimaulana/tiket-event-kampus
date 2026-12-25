import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const rawUser = localStorage.getItem("user");
  let parsedUser = null;
  try {
    parsedUser = rawUser ? JSON.parse(rawUser) : null;
  } catch {
    parsedUser = null;
  }

  const role = String(
    parsedUser?.role?.name ?? parsedUser?.role ?? localStorage.getItem("role") ?? ""
  )
    .trim()
    .toLowerCase();

  async function handleLogout() {
    const token = localStorage.getItem("token");
    try {
      await api.post(
        "/logout",
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
    } catch {
      // Tetap lanjut bersihkan sesi lokal jika request logout gagal
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("role");
      sessionStorage.removeItem("panitia_selected_event");
      navigate("/login", { replace: true });
    }
  }

  useEffect(() => {
    let active = true;

    async function loadDashboardData() {
      setLoading(true);
      setErrorMsg("");

      if (role === "panitia") {
        navigate("/panitia/pilih-event", { replace: true });
        return;
      }

      try {
        const res = await api.get("/tiket");
        const payload = res.data || {};
        const data = payload.data ?? payload;
        const list = Array.isArray(data) ? data : [];
        if (active) setTickets(list);
      } catch (err) {
        if (active) {
          setErrorMsg(
            err?.response?.data?.message ||
              err?.message ||
              "Gagal memuat daftar tiket peserta."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [navigate, role]);

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-200 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Tiket Event Kampus
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              Dashboard Peserta
            </h1>
            <p className="text-sm text-slate-500">
              {parsedUser?.name ? `Halo, ${parsedUser.name}` : "Kelola tiket event kampus Anda"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/panitia/pilih-event"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
            >
              Mode Panitia
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Tiket Event Saya
            </h2>
            <Link
              to="/e-ticket"
              className="text-sm font-bold text-blue-600 hover:underline"
            >
              Buka E-Ticket Lengkap →
            </Link>
          </div>

          {loading && <p className="text-sm text-slate-500">Memuat data tiket...</p>}

          {!loading && errorMsg && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
              {errorMsg}
            </div>
          )}

          {!loading && !errorMsg && tickets.length === 0 && (
            <div className="text-center py-6">
              <p className="text-sm text-slate-500 mb-4">
                Belum ada tiket event yang terdaftar pada akun ini.
              </p>
              <Link
                to="/acara"
                className="inline-block px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition"
              >
                Jelajahi Acara
              </Link>
            </div>
          )}

          {!loading && tickets.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tickets.map((ticket, idx) => (
                <div
                  key={ticket.id ?? ticket.ticket_code ?? idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {ticket.event?.nama || ticket.event_name || ticket.event?.name || `Event #${ticket.event_id ?? idx + 1}`}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Kategori: {ticket.kategori_tiket || ticket.ticket_category || ticket.category || "Umum"}
                    </div>
                    <div className="text-xs font-mono text-blue-700 mt-2 font-bold">
                      {ticket.kode || ticket.ticket_code || ticket.code || "-"}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-emerald-100 text-emerald-800">
                      {ticket.status || "valid"}
                    </span>
                    <Link
                      to={`/e-ticket/${ticket.reservation_id || ticket.reservationId || ""}`}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Lihat QR →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}