import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./routes/ProtectedRoute";
import PilihEvent from "./panitia/PilihEvent";
import ScanTiket from "./panitia/ScanTiket";
import JelajahiAcara from "./pages/JelajahiAcara";
import DetailAcara from "./pages/DetailAcara";
import Reservasi from "./pages/Reservasi";
import KonfirmasiReservasi from "./pages/KonfirmasiReservasi";

const SELECTED_EVENT_KEY = "panitia_selected_event";

function loadSelectedEvent() {
  try {
    const raw = sessionStorage.getItem(SELECTED_EVENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function App() {
  const [selectedEvent, setSelectedEvent] = useState(loadSelectedEvent);

  function handleSelectEvent(eventItem) {
    setSelectedEvent(eventItem);
    try {
      if (eventItem) {
        sessionStorage.setItem(SELECTED_EVENT_KEY, JSON.stringify(eventItem));
      } else {
        sessionStorage.removeItem(SELECTED_EVENT_KEY);
      }
    } catch {
      // Abaikan jika akses storage dibatasi browser
    }
  }

  return (
    <BrowserRouter>
      <Routes>
  <Route path="/" element={<Home />} />
  <Route path="/acara/:id" element={<DetailAcara />} />

  {/* Halaman peserta */}
  <Route path="/acara" element={<JelajahiAcara />} />

  <Route path="/login" element={<Login />} />
  <Route path="/register" element={<Register />} />
  <Route path="/reservasi/:id" element={<Reservasi />} />
  <Route
  path="/reservasi/konfirmasi"
  element={<KonfirmasiReservasi />}
/>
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
            <ProtectedRoute allowedRole="panitia">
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
            <ProtectedRoute allowedRole="panitia">
              <ScanTiket selectedEvent={selectedEvent} />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;