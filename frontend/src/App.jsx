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
import CheckoutReservasi from "./CheckoutReservasi";
import ETicket from "./ETicket";
import Pembayaran from "./pages/Pembayaran";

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
        {/* Halaman publik (bebas akses tanpa login) */}
        <Route path="/" element={<Home />} />
        <Route path="/acara" element={<JelajahiAcara />} />
        <Route path="/acara/:id" element={<DetailAcara />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />


        {/* Alur reservasi peserta (wajib login) */}
        <Route
          path="/reservasi/konfirmasi"
          element={
            <ProtectedRoute>
              <KonfirmasiReservasi />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reservasi/:id"
          element={
            <ProtectedRoute>
              <Reservasi />
            </ProtectedRoute>
          }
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
  path="/pembayaran"
  element={
    <ProtectedRoute>
      <Pembayaran />
    </ProtectedRoute>
  }
/>

        {/* Alur check-in panitia (wajib login & role panitia) */}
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
        <Route
          path="/reservasi/checkout"
          element={
            <ProtectedRoute>
              <CheckoutReservasi />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reservasi/checkout/:reservationId"
          element={
            <ProtectedRoute>
              <CheckoutReservasi />
            </ProtectedRoute>
          }
        />
        <Route
          path="/e-ticket"
          element={
            <ProtectedRoute>
              <ETicket />
            </ProtectedRoute>
          }
        />
        <Route
          path="/e-ticket/:reservationId"
          element={
            <ProtectedRoute>
              <ETicket />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tiket-saya"
          element={
            <ProtectedRoute>
              <ETicket />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;