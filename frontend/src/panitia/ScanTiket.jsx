import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { api } from "../api";

const SELECTED_EVENT_KEY = "panitia_selected_event";

function parseEventJson(raw) {
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" && parsed.id
            ? parsed
            : null;
    } catch {
        return null;
    }
}

function getStoredEvent(stateEvent) {
    if (stateEvent && typeof stateEvent === "object" && stateEvent.id) {
        return stateEvent;
    }
    try {
        return (
            parseEventJson(sessionStorage.getItem(SELECTED_EVENT_KEY)) ||
            parseEventJson(localStorage.getItem(SELECTED_EVENT_KEY)) ||
            null
        );
    } catch {
        return null;
    }
}

function buildFeedback(status, payload, rawCode) {
    const data = payload?.data ?? payload ?? {};
    const ticketCode = data.kode || data.ticket_code || data.code || rawCode;

    if (status === 200) {
        return {
            status,
            bg: "#15803d",
            badge: "VALID • 200",
            headline: "TIKET VALID",
            primary:
                data.nama_peserta ||
                data.participant_name ||
                data.name ||
                "Peserta Terdaftar",
            secondary: `Kategori: ${
                data.kategori_tiket ||
                data.ticket_category ||
                data.category ||
                "Umum"
            }`,
            codeText: ticketCode ? `Kode: ${ticketCode}` : "",
        };
    }

    if (status === 409) {
        const jamMasuk =
            payload?.waktu_check_in ||
            data.waktu_check_in ||
            data.checked_in_at ||
            data.first_checkin_at ||
            "Jam tidak tercatat";
        return {
            status,
            bg: "#dc2626",
            badge: "SUDAH DIPAKAI • 409",
            headline: "DITOLAK — TIKET SUDAH DIPAKAI",
            primary:
                data.nama_peserta ||
                data.participant_name ||
                "Tiket sudah pernah digunakan",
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
            primary:
                payload?.message ||
                "Tiket tidak terdaftar atau tidak berlaku untuk event ini.",
            secondary: ticketCode ? `Kode: ${ticketCode}` : "",
            codeText: "",
        };
    }

    return {
        status,
        bg: "#b91c1c",
        badge: `DITOLAK • ${status}`,
        headline: "TIKET TIDAK TERDAFTAR / SALAH EVENT",
        primary:
            payload?.message || "Kode tiket tidak ditemukan atau salah event.",
        secondary: ticketCode ? `Kode: ${ticketCode}` : "",
        codeText: "",
    };
}

export default function ScanTiket({ selectedEvent }) {
    const location = useLocation();
    const stateEvent = location.state?.event;

    const activeEvent = useMemo(() => {
        if (
            selectedEvent &&
            typeof selectedEvent === "object" &&
            selectedEvent.id
        ) {
            return selectedEvent;
        }
        return getStoredEvent(stateEvent);
    }, [selectedEvent, stateEvent]);

    const activeEventId = activeEvent?.id;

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
            if (!code || !activeEventId || submittingRef.current) return;

            setSubmitting(true);
            try {
                const res = await api.post(`/event/${activeEventId}/check-in`, {
                    kode: code,
                    ticket_code: code,
                });
                setFeedback(buildFeedback(res.status, res.data ?? {}, code));
            } catch (err) {
                const status = err?.response?.status ?? 503;
                const payload = err?.response?.data ?? {};
                if (err?.response) {
                    setFeedback(buildFeedback(status, payload, code));
                } else {
                    setFeedback({
                        status: 503,
                        bg: "#b91c1c",
                        badge: "KONEKSI GAGAL",
                        headline: "GAGAL MENGHUBUNGI SERVER",
                        primary: err?.message || "Periksa koneksi backend API.",
                        secondary: `Kode: ${code}`,
                        codeText: "",
                    });
                }
            } finally {
                setSubmitting(false);
            }
        },
        [activeEventId],
    );

    useEffect(() => {
        if (!activeEventId) return;

        let isMounted = true;
        const qr = new Html5Qrcode(readerId);
        let started = false;

        qr.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (decodedText) => {
                if (!isMounted || feedbackRef.current || submittingRef.current)
                    return;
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
            () => {},
        )
            .then(() => {
                started = true;
                if (!isMounted) {
                    Promise.resolve(qr.stop())
                        .then(() => {
                            try {
                                qr.clear();
                            } catch {}
                        })
                        .catch(() => {});
                }
            })
            .catch(() => {
                if (isMounted) {
                    setCameraError(
                        "Kamera tidak aktif atau izin ditolak. Gunakan input manual di bawah sebagai cadangan.",
                    );
                }
            });

        return () => {
            isMounted = false;
            if (started) {
                Promise.resolve(qr.stop())
                    .then(() => {
                        try {
                            qr.clear();
                        } catch {}
                    })
                    .catch(() => {});
            } else {
                try {
                    qr.clear();
                } catch {}
            }
        };
    }, [activeEventId, processTicketCode]);

    if (!activeEventId) {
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
        <div
            style={{
                maxWidth: "640px",
                margin: "24px auto",
                padding: "0 16px",
            }}
        >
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
                    <h2 style={{ margin: 0 }}>
                        Scan Tiket —{" "}
                        {activeEvent.judul ||
                            activeEvent.name ||
                            activeEvent.title}
                    </h2>
                    <small style={{ color: "#475569" }}>
                        Event ID: {activeEventId}
                    </small>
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
                <p
                    style={{
                        color: "#b45309",
                        fontSize: "13px",
                        marginTop: "10px",
                        textAlign: "center",
                    }}
                >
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
                    <div
                        style={{
                            fontSize: "14px",
                            fontWeight: 700,
                            letterSpacing: "1.5px",
                            marginBottom: "10px",
                        }}
                    >
                        {feedback.badge}
                    </div>
                    <h1
                        style={{
                            fontSize: "clamp(28px, 5vw, 46px)",
                            margin: "0 0 14px",
                            fontWeight: 800,
                        }}
                    >
                        {feedback.headline}
                    </h1>
                    <p
                        style={{
                            fontSize: "clamp(18px, 3vw, 26px)",
                            margin: "0 0 10px",
                            fontWeight: 600,
                        }}
                    >
                        {feedback.primary}
                    </p>
                    {feedback.secondary && (
                        <p
                            style={{
                                fontSize: "19px",
                                margin: "0 0 8px",
                                fontWeight: 500,
                            }}
                        >
                            {feedback.secondary}
                        </p>
                    )}
                    {feedback.codeText && (
                        <p
                            style={{
                                fontSize: "15px",
                                margin: "0 0 24px",
                                opacity: 0.9,
                                fontFamily: "monospace",
                            }}
                        >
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
