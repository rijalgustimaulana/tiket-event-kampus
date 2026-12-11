import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LogoutButton({ className = "" }) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    if (loading) return;
    setLoading(true);

    const token = localStorage.getItem("token");

    try {
      if (token) {
        await fetch("http://127.0.0.1:8000/api/v1/logout", {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {
      // Tetap lanjutkan pembersihan sesi lokal meski jaringan bermasalah
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("role");
      localStorage.removeItem("panitia_selected_event");
      sessionStorage.removeItem("panitia_selected_event");
      setLoading(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={
        className ||
        "px-4 py-2 bg-rose-600 text-white text-sm font-medium rounded-lg hover:bg-rose-700 disabled:opacity-60 transition cursor-pointer"
      }
    >
      {loading ? "Keluar..." : "Logout"}
    </button>
  );
}