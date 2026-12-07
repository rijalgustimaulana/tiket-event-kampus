import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";

function buildFeedback(status, payload, rawCode) {
  const data = payload?.data ?? payload ?? {};
  const ticketCode = data.ticket_code || data.code || rawCode;

  if (status === 200) {
    return {
      status,
      bg: "#15803d",
      badge: "VALID • 200",
      headline: "TIKET VALID",
      primary: data.participant_name || data.name || "Peserta Terdaftar",
      secondary: `Kategori: ${data.ticket_category || data.category || data.type || "Umum"}`,
      codeText: ticketCode ? `Kode: ${ticketCode}` : "",
    };
  }

  if (status === 409) {
    const jamMasuk =
      data.checked_in_at ||
      data.first_checkin_at ||
      data.checkin_at ||
      data.entry_time ||
      "Jam tidak tercatat";
    return {
      status,
      bg: "#dc2626",
      badge: "SUDAH DIPAKAI • 409",
      headline: "DITOLAK — TIKET SUDAH DIPAKAI",
      primary: data.participant_name || data.name || "Tiket sudah pernah digunakan",
      secondary: `Jam masuk pertama: ${jamMasuk}`,
      codeText: ticketCode ? `Kode: ${ticketCode}` : "",
    };
  }

  if (status === 422) {
    return {
      status,
      bg: "#d97706",
      badge: "TIDAK VALID / SALAH EVENT • 422",
      headline: "TIKET TIDAK TERDAFTAR / SALAH EVENT",
      primary: payload?.message || "Tiket tidak terdaftar atau tidak berlaku untuk event ini.",
      secondary: ticketCode ? `Kode: ${ticketCode}` : "",
      codeText: "",
    };
  }

  return {
    status,
    bg: "#b91c1c",
    badge: `DITOLAK • ${status}`,
    headline: "TIKET TIDAK TERDAFTAR / SALAH EVENT",
    primary: payload?.message || "Kode tiket tidak ditemukan atau salah event.",
    secondary: ticketCode ? `Kode: ${ticketCode}` : "",
    codeText: "",
  };
}

export default function ScanTiket({ selectedEvent }) {
  const [manualCode, setManualCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [cameraError, setCameraError] = useState("");

  const readerId = "panitia-qr-reader";
  const lastScanRef = useRef({ code: "", time: 0 });
  const submittingRef = useRef(false);
  const feedbackRef = useRef(null);

  submittingRef.current = submitting;
  feedbackRef.current = feedback;

  const processTicketCode = useCallback(
    async (rawCode) => {
      const code = (rawCode || "").trim();
      if (!code || !selectedEvent?.id || submittingRef.current) return;

      setSubmitting(true);
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/tickets/scan", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            event_id: selectedEvent.id,
            ticket_code: code,
          }),
        });

        const payload = await res.json().catch(() => ({}));
        setFeedback(buildFeedback(res.status, payload, code));
      } catch (err) {
        setFeedback({
          status: 503,
          bg: "#b91c1c",
          badge: "KONEKSI GAGAL",
          headline: "GAGAL MENGHUBUNGI SERVER",
          primary: err.message || "Periksa koneksi backend API.",
          secondary: `Kode: ${code}`,
          codeText: "",
        });
      } finally {
        setSubmitting(false);
      }
    },
    [selectedEvent]
  );

  useEffect(() => {
    if (!selectedEvent?.id) return;

    const qr = new Html5Qrcode(readerId);
    let started = false;

    qr.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      (decodedText) => {
        if (feedbackRef.current || submittingRef.current) return;
        const now = Date.now();
        if (
          lastScanRef.current.code === decodedText &&
          now - lastScanRef.current.time < 2000
        ) {
          return;
        }
        lastScanRef.current = { code: decodedText, time: now };
        processTicketCode(decodedText);
      },
      () => {}
    )
      .then(() => {
        started = true;
      })
      .catch(() => {
        setCameraError(
          "Kamera tidak aktif atau izin ditolak. Gunakan input manual di bawah sebagai cadangan."
        );
      });

    return () => {
      if (started) {
        qr.stop()
          .then(() => qr.clear())
          .catch(() => {});
      } else {
        qr.clear().catch(() => {});
      }
    };
  }, [selectedEvent, processTicketCode]);

  if (!selectedEvent?.id) {
    return <Navigate to="/panitia/pilih-event" replace />;
  }

  function handleManualSubmit(e) {
    e.preventDefault();
    processTicketCode(manualCode);
  }

  function handleNextScan() {
    setFeedback(null);
    setManualCode("");
    lastScanRef.current = { code: "", time: 0 };
  }

  return (
    <div style={{ maxWidth: "640px", margin: "24px auto", padding: "0 16px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Scan Tiket — {selectedEvent.name || selectedEvent.title}</h2>
          <small style={{ color: "#475569" }}>Event ID: {selectedEvent.id}</small>
        </div>
        <Link to="/panitia/pilih-event">Ganti Event</Link>
      </div>

      <div
        id={readerId}
        style={{
          width: "100%",
          maxWidth: "420px",
          margin: "0 auto",
          borderRadius: "12px",
          overflow: "hidden",
          background: "#0f172a",
        }}
      />

      {cameraError && (
        <p style={{ color: "#b45309", fontSize: "13px", marginTop: "10px", textAlign: "center" }}>
          {cameraError}
        </p>
      )}

      <form
        onSubmit={handleManualSubmit}
        style={{ display: "flex", gap: "8px", marginTop: "20px" }}
      >
        <input
          type="text"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          placeholder="Input manual kode tiket (cadangan demo)"
          style={{
            flex: 1,
            padding: "11px 14px",
            borderRadius: "8px",
            border: "1px solid #94a3b8",
            fontSize: "15px",
          }}
        />
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "11px 18px",
            borderRadius: "8px",
            border: "none",
            background: "#1d4ed8",
            color: "#ffffff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {submitting ? "Cek..." : "Verifikasi"}
        </button>
      </form>

      {feedback && (
        <div
          role="alert"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            backgroundColor: feedback.bg,
            color: "#ffffff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "28px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 700, letterSpacing: "1.5px", marginBottom: "10px" }}>
            {feedback.badge}
          </div>
          <h1 style={{ fontSize: "clamp(28px, 5vw, 46px)", margin: "0 0 14px", fontWeight: 800 }}>
            {feedback.headline}
          </h1>
          <p style={{ fontSize: "clamp(18px, 3vw, 26px)", margin: "0 0 10px", fontWeight: 600 }}>
            {feedback.primary}
          </p>
          {feedback.secondary && (
            <p style={{ fontSize: "19px", margin: "0 0 8px", fontWeight: 500 }}>
              {feedback.secondary}
            </p>
          )}
          {feedback.codeText && (
            <p style={{ fontSize: "15px", margin: "0 0 24px", opacity: 0.9, fontFamily: "monospace" }}>
              {feedback.codeText}
            </p>
          )}
          <button
            type="button"
            onClick={handleNextScan}
            style={{
              padding: "14px 28px",
              fontSize: "16px",
              fontWeight: 700,
              borderRadius: "10px",
              border: "2px solid #ffffff",
              background: "rgba(0, 0, 0, 0.25)",
              color: "#ffffff",
              cursor: "pointer",
            }}
          >
            Scan Tiket Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}