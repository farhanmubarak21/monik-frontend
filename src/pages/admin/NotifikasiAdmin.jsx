// pages/admin/NotifikasiAdmin.jsx
import { useEffect, useState } from "react";
import api from "../../api/axios";
import socket from "../../api/socket";
import Swal from "sweetalert2";
import {
  Bell, CheckCircle, XCircle, Clock3, ClipboardList,
} from "lucide-react";
import { formatWaktu } from "../../utils/formatWaktu";

export default function NotifikasiAdmin() {
  const [notifikasi,  setNotifikasi]  = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [perPage,     setPerPage]     = useState(8);
  const [page,        setPage]        = useState(1);
  const [catatan,     setCatatan]     = useState({});
  const [processing,  setProcessing]  = useState({});

  const fetchNotifikasi = async () => {
    try {
      const res = await api.get("/notifikasi/all");
      const filtered = (res.data.data || []).filter(
        (n) => n.tipe_notifikasi === "pengajuan" && n.is_read === false
      );
      setNotifikasi(filtered);
    } catch (err) {
      console.error("Gagal ambil notifikasi:", err);
    } finally {
      setLoading(false);
    }
  };

  const prosesPengajuan = async (notif_id, status) => {
    const catatanText = catatan[notif_id] || "";
    const label = status === "diterima" ? "Setujui" : "Tolak";

    const result = await Swal.fire({
      title: status === "diterima" ? "✅ Setujui pengajuan ini?" : "❌ Tolak pengajuan ini?",
      text:  catatanText ? `Catatan: "${catatanText}"` : "Tidak ada catatan.",
      icon:  status === "diterima" ? "question" : "warning",
      showCancelButton:   true,
      confirmButtonText:  label,
      cancelButtonText:   "Batal",
      confirmButtonColor: status === "diterima" ? "#0f766e" : "#dc2626",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    setProcessing((prev) => ({ ...prev, [notif_id]: true }));
    try {
      await api.patch(`/notifikasi/${notif_id}/proses`, {
        status,
        catatan_admin: catatanText || null,
      });
      setNotifikasi((prev) => prev.filter((n) => n.id !== notif_id));
      setCatatan((prev) => { const c = { ...prev }; delete c[notif_id]; return c; });

      Swal.fire({
        icon:  "success",
        title: status === "diterima" ? "Pengajuan Disetujui!" : "Pengajuan Ditolak",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire("Gagal", "Gagal memproses pengajuan.", "error");
      console.error(err);
    } finally {
      setProcessing((prev) => ({ ...prev, [notif_id]: false }));
    }
  };

  useEffect(() => {
    fetchNotifikasi();

    const handler = (data) => {
      if (data?.tipe_notifikasi !== "pengajuan") return;
      setNotifikasi((prev) => {
        if (prev.find((n) => n.id === data.id)) return prev;
        return [data, ...prev];
      });
    };
    socket.on("notifikasi_baru", handler);
    return () => socket.off("notifikasi_baru", handler);
  }, []);

  const totalPages   = Math.ceil(notifikasi.length / perPage);
  const firstIndex   = (page - 1) * perPage;
  const currentNotif = notifikasi.slice(firstIndex, firstIndex + perPage);

  return (
    <div className="space-y-3">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <Bell size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Notifikasi Pengajuan</h1>
            <p className="text-xs text-gray-500">
              {notifikasi.length} pengajuan menunggu persetujuan
            </p>
          </div>
        </div>
        <select
          value={perPage}
          onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          {[5, 8, 10, 20].map((n) => <option key={n} value={n}>{n} / halaman</option>)}
        </select>
      </div>

      {/* LIST */}
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border p-5 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-2/3 mb-4" />
              <div className="h-10 bg-gray-100 rounded-xl" />
              <div className="flex gap-2 mt-4">
                <div className="h-9 bg-gray-100 rounded-xl w-28" />
                <div className="h-9 bg-gray-100 rounded-xl w-28" />
              </div>
            </div>
          ))
        ) : currentNotif.length === 0 ? (
          <div className="bg-white rounded-xl border p-12 text-center">
            <ClipboardList size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium text-sm">Tidak ada pengajuan yang menunggu</p>
            <p className="text-gray-400 text-xs mt-1">Semua pengajuan sudah diproses</p>
          </div>
        ) : currentNotif.map((item) => {
          const lines       = (item.pesan || "").split("\n");
          const isProcessing = processing[item.id];

          return (
            <div key={item.id}
              className="bg-white border border-yellow-200 rounded-xl p-4 lg:p-5 hover:shadow-md transition"
              style={{ borderLeftWidth: 3, borderLeftColor: "#0f766e" }}>

              <div className="flex gap-4">
                {/* Ikon */}
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: "linear-gradient(135deg,#0f766e20,#0284c720)" }}>
                  <ClipboardList size={18} style={{ color: "#0f766e" }} />
                </div>

                <div className="flex-1 min-w-0">
                  {/* Judul */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-bold text-gray-800 text-sm">Pengajuan Baru</h3>
                    <span className="text-[10px] font-semibold text-white px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: "linear-gradient(to right,#f59e0b,#d97706)" }}>
                      Menunggu
                    </span>
                  </div>

                  {/* Detail pesan */}
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5 mb-3 space-y-0.5">
                    {lines.map((line, idx) => {
                      if (!line.trim()) return null;
                      return <p key={idx} className="text-xs text-gray-700">{line}</p>;
                    })}
                  </div>

                  {/* Waktu */}
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mb-3">
                    <Clock3 size={11} />
                    {formatWaktu(item.waktu_notif)}
                  </div>

                  {/* Catatan inline */}
                  <div className="mb-3">
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">
                      Catatan untuk peminjam{" "}
                      <span className="text-gray-400 font-normal">(opsional)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Contoh: Ambil kunci di pos keamanan pukul 08.00 WIB..."
                      value={catatan[item.id] || ""}
                      onChange={(e) => setCatatan((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      className="w-full border rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-teal-400 resize-none placeholder:text-gray-300"
                      disabled={isProcessing}
                    />
                  </div>

                  {/* Tombol Setujui / Tolak */}
                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => prosesPengajuan(item.id, "diterima")}
                      disabled={isProcessing}
                      className="flex items-center gap-2 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition hover:opacity-90 shadow-sm disabled:opacity-50"
                      style={{ background: "linear-gradient(to right,#059669,#10b981)" }}>
                      <CheckCircle size={14} />
                      Setujui
                    </button>
                    <button
                      onClick={() => prosesPengajuan(item.id, "ditolak")}
                      disabled={isProcessing}
                      className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition shadow-sm disabled:opacity-50">
                      <XCircle size={14} />
                      Tolak
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PAGINATION */}
      {!loading && notifikasi.length > perPage && (
        <div className="flex items-center justify-between px-1 text-xs text-gray-500">
          <span>{firstIndex + 1}–{Math.min(firstIndex + perPage, notifikasi.length)} dari {notifikasi.length}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100">← Prev</button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
              const p = totalPages <= 3 ? i + 1 : Math.max(1, Math.min(page - 1, totalPages - 2)) + i;
              return (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-7 h-7 rounded-lg font-medium text-[11px] ${page === p ? "text-white" : "border text-gray-600"}`}
                  style={page === p ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>{p}</button>
              );
            })}
            <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100">Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}