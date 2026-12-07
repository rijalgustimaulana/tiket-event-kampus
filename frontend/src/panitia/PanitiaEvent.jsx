import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function PilihEvent({ selectedEvent, onSelectEvent }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/panitia/events", {
          headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload.message || `Gagal memuat event (${res.status})`);
        }
        const list = Array.isArray(payload) ? payload : payload.data || [];
        if (active) setEvents(list);
      } catch (err) {
        if (active) {
          setError(err.message || "Terjadi kesalahan saat mengambil data event");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, []);

  function handlePilih(ev) {
    onSelectEvent(ev);
    navigate("/panitia/scan");
  }

  return (
    <div style={{ maxWidth: "680px", margin: "32px auto", padding: "0 16px" }}>
      <h2>Pilih Event Aktif</h2>
      <p>Pilih event yang ditugaskan kepada Anda sebelum memulai scan tiket.</p>

      {selectedEvent && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            marginBottom: "14px",
            fontSize: "14px",
          }}
        >
          Event aktif saat ini: <strong>{selectedEvent.name || selectedEvent.title}</strong>
        </div>
      )}

      {loading && <p>Memuat daftar event...</p>}
      {error && <p style={{ color: "#dc2626", fontWeight: 600 }}>{error}</p>}

      {!loading && !error && events.length === 0 && (
        <p>Belum ada event yang ditugaskan ke akun panitia ini.</p>
      )}

      <div style={{ display: "grid", gap: "12px", marginTop: "12px" }}>
        {events.map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => handlePilih(ev)}
            style={{
              textAlign: "left",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              cursor: "pointer",
            }}
          >
            <div style={{ fontSize: "16px", fontWeight: 700 }}>
              {ev.name || ev.title || `Event #${ev.id}`}
            </div>
            <div style={{ fontSize: "13px", color: "#475569", marginTop: "4px" }}>
              {[ev.event_date || ev.date, ev.location].filter(Boolean).join(" • ") ||
                "Detail jadwal belum tersedia"}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}