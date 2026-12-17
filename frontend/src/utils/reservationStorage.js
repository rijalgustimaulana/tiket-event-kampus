export const RESERVATION_DURATION_MS = 10 * 60 * 1000; // 10 menit
export const MAX_TICKETS_PER_EVENT = 2;

const RESERVATIONS_KEY = "campustix_reservations";
const TICKETS_KEY = "campustix_tickets";
const LEGACY_SESSION_KEY = "campustix_reservation";

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan jika akses storage dibatasi browser
  }
}

export function getCurrentUserKey() {
  const user = readJson(localStorage, "user", null);
  if (user?.id != null) return `id_${user.id}`;
  if (user?.email) return `email_${String(user.email).trim().toLowerCase()}`;
  return "guest";
}

export function getStoredRole() {
  const user = readJson(localStorage, "user", null);
  const raw =
    user?.role?.name ??
    user?.role ??
    localStorage.getItem("role") ??
    "";
  return String(raw).trim().toLowerCase();
}

export function parseHarga(harga) {
  if (!harga || String(harga).trim().toLowerCase() === "gratis") return 0;
  return Number(String(harga).replace(/[^\d]/g, "") || 0);
}

export function formatRupiah(angka) {
  const num = Number(angka) || 0;
  if (num === 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function getRemainingSeconds(expiresAt, now = Date.now()) {
  if (!expiresAt) return 0;
  return Math.max(0, Math.ceil((Number(expiresAt) - now) / 1000));
}

export function formatCountdown(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const menit = Math.floor(safe / 60);
  const detik = safe % 60;
  return `${String(menit).padStart(2, "0")}:${String(detik).padStart(2, "0")}`;
}

function generateId(prefix) {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now()}-${rand}`;
}

function generateTicketCode(eventId) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint8Array(8);
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) {
      randomPart += chars[arr[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 8; i++) {
      randomPart += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `TKT-${eventId}-${randomPart}`;
}

function loadAndSweepAllReservations(now = Date.now()) {
  const rawList = readJson(localStorage, RESERVATIONS_KEY, []);
  let list = Array.isArray(rawList) ? rawList : [];
  let changed = false;

  // Migrasi satu kali jika masih ada sisa data lama di sessionStorage
  const legacy = readJson(sessionStorage, LEGACY_SESSION_KEY, null);
  if (legacy?.event?.id && legacy?.expiresAt) {
    const ownerKey = getCurrentUserKey();
    const alreadyExists = list.some(
      (r) =>
        r.ownerKey === ownerKey &&
        String(r.event?.id) === String(legacy.event.id) &&
        Number(r.expiresAt) === Number(legacy.expiresAt)
    );
    if (!alreadyExists) {
      list = [
        {
          id: legacy.id || generateId("RSV"),
          ownerKey,
          event: legacy.event,
          nama: legacy.nama || "",
          email: legacy.email || "",
          telepon: legacy.telepon || "",
          jumlah: Number(legacy.jumlah) || 1,
          total: Number(legacy.total) || 0,
          createdAt: legacy.createdAt || now,
          expiresAt: Number(legacy.expiresAt),
          status: Number(legacy.expiresAt) > now ? "aktif" : "kedaluwarsa",
          confirmedAt: null,
        },
        ...list,
      ];
      changed = true;
    }
    try {
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    } catch {
      // Abaikan
    }
  }

  // Sweep otomatis reservasi aktif yang sudah lewat expiresAt -> kedaluwarsa
  const swept = list.map((r) => {
    if (r.status === "aktif" && Number(r.expiresAt) <= now) {
      changed = true;
      return { ...r, status: "kedaluwarsa" };
    }
    return r;
  });

  if (changed) {
    writeJson(localStorage, RESERVATIONS_KEY, swept);
  }
  return swept;
}

function loadAllTickets() {
  const raw = readJson(localStorage, TICKETS_KEY, []);
  return Array.isArray(raw) ? raw : [];
}

export function getUserReservations(now = Date.now()) {
  const ownerKey = getCurrentUserKey();
  return loadAndSweepAllReservations(now)
    .filter((r) => r.ownerKey === ownerKey)
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

export function getUserTickets() {
  const ownerKey = getCurrentUserKey();
  return loadAllTickets()
    .filter((t) => t.ownerKey === ownerKey)
    .sort((a, b) => Number(b.issuedAt || 0) - Number(a.issuedAt || 0));
}

export function getReservationById(reservationId, now = Date.now()) {
  if (!reservationId) return null;
  return (
    getUserReservations(now).find(
      (r) => String(r.id) === String(reservationId)
    ) || null
  );
}

export function getActiveReservationByEvent(eventId, now = Date.now()) {
  if (eventId == null) return null;
  return (
    getUserReservations(now).find(
      (r) =>
        String(r.event?.id) === String(eventId) &&
        r.status === "aktif" &&
        Number(r.expiresAt) > now
    ) || null
  );
}

export function getTicketsByReservationId(reservationId) {
  if (!reservationId) return [];
  return getUserTickets().filter(
    (t) => String(t.reservationId) === String(reservationId)
  );
}

export function getEventTicketStats(eventId, now = Date.now()) {
  const activeReservation = getActiveReservationByEvent(eventId, now);
  const confirmedTickets = getUserTickets().filter(
    (t) => String(t.event?.id) === String(eventId)
  );
  const activeCount = activeReservation
    ? Number(activeReservation.jumlah) || 0
    : 0;
  const confirmedCount = confirmedTickets.length;
  const totalUsed = activeCount + confirmedCount;

  return {
    activeReservation,
    confirmedTickets,
    activeCount,
    confirmedCount,
    totalUsed,
    remainingQuota: Math.max(0, MAX_TICKETS_PER_EVENT - totalUsed),
  };
}

export function getUserCollectionSummary(now = Date.now()) {
  const reservations = getUserReservations(now);
  const activeReservations = reservations.filter(
    (r) => r.status === "aktif" && Number(r.expiresAt) > now
  );
  const tickets = getUserTickets();
  return {
    activeReservations,
    tickets,
    activeCount: activeReservations.length,
    ticketCount: tickets.length,
    totalBadge: activeReservations.length + tickets.length,
  };
}

export function createReservation({ event, nama, email, telepon, jumlah }) {
  const now = Date.now();
  const ownerKey = getCurrentUserKey();
  const all = loadAndSweepAllReservations(now);

  // Jika sudah ada reservasi aktif untuk event ini, JANGAN reset timer ke 10 menit
  const existingActive = all.find(
    (r) =>
      r.ownerKey === ownerKey &&
      String(r.event?.id) === String(event?.id) &&
      r.status === "aktif" &&
      Number(r.expiresAt) > now
  );
  if (existingActive) {
    return {
      ok: true,
      reused: true,
      reservation: existingActive,
    };
  }

  const confirmedCount = loadAllTickets().filter(
    (t) =>
      t.ownerKey === ownerKey && String(t.event?.id) === String(event?.id)
  ).length;

  const qty = Number(jumlah) || 1;
  const sisaBoleh = Math.max(0, MAX_TICKETS_PER_EVENT - confirmedCount);
  if (qty > sisaBoleh) {
    return {
      ok: false,
      code: 422,
      message:
        sisaBoleh === 0
          ? "Batas maksimal 2 tiket per akun untuk event ini sudah tercapai."
          : `Anda sudah memiliki ${confirmedCount} tiket. Sisa batas reservasi untuk event ini hanya ${sisaBoleh} tiket.`,
    };
  }

  const harga = parseHarga(event?.harga);
  const newReservation = {
    id: generateId("RSV"),
    ownerKey,
    event,
    nama: String(nama || "").trim(),
    email: String(email || "").trim(),
    telepon: String(telepon || "").trim(),
    jumlah: qty,
    total: harga * qty,
    createdAt: now,
    expiresAt: now + RESERVATION_DURATION_MS,
    status: "aktif",
    confirmedAt: null,
  };

  writeJson(localStorage, RESERVATIONS_KEY, [newReservation, ...all]);
  return {
    ok: true,
    reused: false,
    reservation: newReservation,
  };
}

export function confirmReservation(reservationId) {
  const now = Date.now();
  const ownerKey = getCurrentUserKey();
  const all = loadAndSweepAllReservations(now);
  const index = all.findIndex(
    (r) => String(r.id) === String(reservationId) && r.ownerKey === ownerKey
  );

  if (index === -1) {
    return {
      ok: false,
      code: 404,
      message: "Data reservasi tidak ditemukan.",
    };
  }

  const target = all[index];

  // Idempotent: jika sudah pernah dikonfirmasi, langsung kembalikan tiketnya
  if (target.status === "dikonfirmasi") {
    return {
      ok: true,
      alreadyConfirmed: true,
      reservation: target,
      tickets: getTicketsByReservationId(target.id),
    };
  }

  if (target.status === "dibatalkan") {
    return {
      ok: false,
      code: 422,
      message: "Reservasi ini sudah dibatalkan.",
    };
  }

  if (target.status !== "aktif" || Number(target.expiresAt) <= now) {
    all[index] = { ...target, status: "kedaluwarsa" };
    writeJson(localStorage, RESERVATIONS_KEY, all);
    return {
      ok: false,
      code: 410,
      message:
        "Waktu reservasi 10 menit telah habis (410 Gone). Silakan buat reservasi ulang dari Detail Acara.",
    };
  }

  const qty = Number(target.jumlah) || 1;
  const hargaSatuan = qty > 0 ? Math.round((Number(target.total) || 0) / qty) : 0;

  const updatedReservation = {
    ...target,
    status: "dikonfirmasi",
    confirmedAt: now,
  };
  all[index] = updatedReservation;
  writeJson(localStorage, RESERVATIONS_KEY, all);

  const allTickets = loadAllTickets();
  const newTickets = Array.from({ length: qty }, (_, idx) => ({
    id: generateId(`TKT${idx + 1}`),
    kode: generateTicketCode(target.event?.id ?? "0"),
    reservationId: target.id,
    ownerKey,
    event: target.event,
    namaPemesan: target.nama,
    emailPemesan: target.email,
    teleponPemesan: target.telepon,
    kategoriTiket: target.event?.kategori || "Umum",
    hargaSatuan,
    nomorKursi: idx + 1,
    totalTiketPesanan: qty,
    status: "valid", // "valid" | "terpakai"
    issuedAt: now,
    checkedInAt: null,
  }));

  writeJson(localStorage, TICKETS_KEY, [...newTickets, ...allTickets]);

  return {
    ok: true,
    alreadyConfirmed: false,
    reservation: updatedReservation,
    tickets: newTickets,
  };
}

export function cancelReservation(reservationId) {
  const now = Date.now();
  const ownerKey = getCurrentUserKey();
  const all = loadAndSweepAllReservations(now);
  const index = all.findIndex(
    (r) => String(r.id) === String(reservationId) && r.ownerKey === ownerKey
  );

  if (index === -1) return false;
  if (all[index].status !== "aktif") return false;

  all[index] = {
    ...all[index],
    status: "dibatalkan",
    cancelledAt: now,
  };
  writeJson(localStorage, RESERVATIONS_KEY, all);
  return true;
}