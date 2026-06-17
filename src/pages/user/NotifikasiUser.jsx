// pages/user/NotifikasiUser.jsx
import { useEffect, useState } from "react";
import api from "../../api/axios";
import socket from "../../api/socket";
import { Bell, CheckCircle, AlertTriangle, Info, Clock3, RotateCcw } from "lucide-react";
import { formatWaktu } from "../../utils/formatWaktu";

export default function NotifikasiUser() {
  const [notifikasi, setNotifikasi] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [perPage,    setPerPage]    = useState(10);
  const [page,       setPage]       = useState(1);

  const fetchNotifikasi = async () => {
    try {
      const res = await api.get("/notifikasi");
      setNotifikasi(res.data.data);
    } catch { }
    finally { setLoading(false); }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifikasi/${id}/read`);
      setNotifikasi((prev) =>
        prev.map((item) => item.id === id ? { ...item, is_read: true } : item)
      );
    } catch { }
  };

  useEffect(() => {
    fetchNotifikasi();
    api.patch("/notifikasi/mark-all-user").catch(() => {});

    const handler = (data) => {
      setNotifikasi((prev) => {
        if (prev.find((n) => n.id === data.id)) return prev;
        return [data, ...prev];
      });
    };
    socket.on("notifikasi_baru", handler);
    return () => socket.off("notifikasi_baru", handler);
  }, []);

  // Label & style berdasarkan tipe notifikasi
  const getTipeStyle = (tipe) => {
    switch (tipe) {
      case "status":
        return {
          border: "border-emerald-200",
          bg:     "bg-emerald-50",
          icon:   <CheckCircle size={20} className="text-emerald-600" />,
          label:  "Status Peminjaman",
        };
      case "pengembalian":
        return {
          border: "border-blue-200",
          bg:     "bg-blue-50",
          icon:   <RotateCcw size={20} className="text-blue-600" />,
          label:  "Info Pengembalian",
        };
      case "peringatan":
        return {
          border: "border-orange-200",
          bg:     "bg-orange-50",
          icon:   <AlertTriangle size={20} className="text-orange-500" />,
          label:  "Peringatan",
        };
      default:
        return {
          border: "border-gray-200",
          bg:     "bg-white",
          icon:   <Info size={20} className="text-gray-400" />,
          label:  "Informasi",
        };
    }
  };

  const totalPages   = Math.ceil(notifikasi.length / perPage);
  const firstIndex   = (page - 1) * perPage;
  const currentNotif = notifikasi.slice(firstIndex, firstIndex + perPage);
  const belumDibaca  = notifikasi.filter((n) => !n.is_read).length;

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <Bell size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Notifikasi Saya</h1>
            <p className="text-xs text-gray-500">
              {notifikasi.length} notifikasi · {belumDibaca} belum dibaca
            </p>
          </div>
        </div>
        <select
          value={perPage}
          onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          {[5, 10, 20].map((n) => <option key={n} value={n}>{n} / halaman</option>)}
        </select>
      </div>

      {/* LIST */}
      <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-100 rounded w-1/3" />
                    <div className="h-3 bg-gray-100 rounded w-3/4" />
                  </div>
                </div>
              </div>
            ))
          ) : currentNotif.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-20 text-gray-400">
              <Bell size={48} className="text-gray-200 mb-3" />
              <p className="font-medium text-sm">Belum ada notifikasi</p>
              <p className="text-xs text-gray-300 mt-1">Notifikasi akan muncul di sini</p>
            </div>
          ) : currentNotif.map((item) => {
            const style = getTipeStyle(item.tipe_notifikasi);
            return (
              <div
                key={item.id}
                onClick={() => markAsRead(item.id)}
                className={`rounded-xl border p-4 cursor-pointer transition hover:shadow-sm ${style.border} ${!item.is_read ? style.bg : "bg-white"}`}>
                <div className="flex gap-3">
                  {/* Ikon tipe */}
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${!item.is_read ? "bg-white shadow-sm" : "bg-gray-50"}`}>
                    {style.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Label + badge baru */}
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-700">{style.label}</span>
                        {!item.is_read && (
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}
                          />
                        )}
                      </div>
                      {!item.is_read && (
                        <span
                          className="text-[10px] font-semibold text-white px-2 py-0.5 rounded-full flex-shrink-0"
                          style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
                          Baru
                        </span>
                      )}
                    </div>

                    {/* Isi pesan */}
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                      {item.pesan}
                    </p>

                    {/* Waktu */}
                    <div className="flex items-center gap-1.5 mt-2 text-[11px] text-gray-400">
                      <Clock3 size={11} />
                      {formatWaktu(item.waktu_notif)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* PAGINATION */}
        {notifikasi.length > perPage && (
          <div className="flex items-center justify-between px-4 py-2 border-t bg-gray-50 text-xs text-gray-500">
            <span>
              {firstIndex + 1}–{Math.min(firstIndex + perPage, notifikasi.length)} dari {notifikasi.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100">
                ← Prev
              </button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                const p = totalPages <= 3 ? i + 1 : Math.max(1, Math.min(page - 1, totalPages - 2)) + i;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg font-medium text-[11px] ${page === p ? "text-white" : "border text-gray-600"}`}
                    style={page === p ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>
                    {p}
                  </button>
                );
              })}
              <button
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100">
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}