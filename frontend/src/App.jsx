import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./routes/ProtectedRoute";
import PilihEvent from "./panitia/PilihEvent";
import ScanTiket from "./panitia/ScanTiket";

const SELECTED_EVENT_KEY = "panitia_selected_event";

function parseStoredEvent(raw) {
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

function loadSelectedEvent() {
    try {
        return (
            parseStoredEvent(sessionStorage.getItem(SELECTED_EVENT_KEY)) ||
            parseStoredEvent(localStorage.getItem(SELECTED_EVENT_KEY)) ||
            null
        );
    } catch {
        return null;
    }
}

function App() {
    const [selectedEvent, setSelectedEvent] = useState(loadSelectedEvent);

    function handleSelectEvent(eventItem) {
        setSelectedEvent(eventItem || null);
        try {
            if (eventItem) {
                const serialized = JSON.stringify(eventItem);
                sessionStorage.setItem(SELECTED_EVENT_KEY, serialized);
                localStorage.setItem(SELECTED_EVENT_KEY, serialized);
            } else {
                sessionStorage.removeItem(SELECTED_EVENT_KEY);
                localStorage.removeItem(SELECTED_EVENT_KEY);
            }
        } catch {
            // Abaikan jika akses storage dibatasi browser
        }
    }

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/panitia"
                    element={<Navigate to="/panitia/pilih-event" replace />}
                />
                <Route
                    path="/panitia/pilih-event"
                    element={
                        <ProtectedRoute
                            allowedRole="panitia"
                            unauthorizedTo="/dashboard"
                        >
                            <PilihEvent
                                selectedEvent={selectedEvent}
                                onSelectEvent={handleSelectEvent}
                            />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/panitia/scan"
                    element={
                        <ProtectedRoute
                            allowedRole="panitia"
                            unauthorizedTo="/dashboard"
                        >
                            <ScanTiket selectedEvent={selectedEvent} />
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
