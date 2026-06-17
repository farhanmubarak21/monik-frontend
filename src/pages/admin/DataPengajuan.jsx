// pages/admin/DataPengajuan.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import Swal from "sweetalert2";
import {
  ClipboardList, CheckCircle, Search,
  Pin, XCircle, User, Car, CheckCheck,
} from "lucide-react";
import { formatWaktuShort } from "../../utils/formatWaktu";
import { useSort } from "../../hooks/useSort";

function SortIcon({ col, config }) {
  if (!config || config.key !== col)
    return <span className="ml-1 text-[10px] text-gray-300 inline-flex flex-col leading-[6px]"><span>▲</span><span>▼</span></span>;
  return <span className="ml-1 text-[10px] font-bold" style={{ color: "#0f766e" }}>{config.direction === "asc" ? "▲" : "▼"}</span>;
}

function SortTh({ col, config, onSort, children, className = "" }) {
  const active = config?.key === col;
  return (
    <th onClick={() => onSort(col)}
      className={`px-3 py-2.5 text-left text-xs font-semibold cursor-pointer select-none whitespace-nowrap transition ${
        active ? "text-teal-700 bg-teal-50" : "text-gray-500 hover:bg-gray-100"
      } ${className}`}>
      {children}<SortIcon col={col} config={config} />
    </th>
  );
}

export default function DataPengajuan() {
  const [pengajuan,    setPengajuan]    = useState([]);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [perPage,      setPerPage]      = useState(10);
  const [page,         setPage]         = useState(1);
  const [loading,      setLoading]      = useState(true);
  const [catatan,      setCatatan]      = useState({});
  const [processing,   setProcessing]   = useState({});

  const fetchPengajuan = async () => {
    try {
      const res = await api.get("/pengajuan");
      setPengajuan(res.data.data);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPengajuan(); }, []);

  const prosesPengajuan = async (id, status) => {
    const catatanText = catatan[id] || "";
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

    setProcessing((prev) => ({ ...prev, [id]: true }));
    try {
      await api.put(`/pengajuan/${id}`, {
        status_pengajuan: status,
        catatan_admin: catatanText || null,
      });
      Swal.fire({
        icon:  "success",
        title: status === "diterima" ? "Pengajuan Disetujui!" : "Pengajuan Ditolak",
        timer: 1500,
        showConfirmButton: false,
      });
      setCatatan((prev) => { const c = { ...prev }; delete c[id]; return c; });
      fetchPengajuan();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Terjadi kesalahan", "error");
    } finally {
      setProcessing((prev) => ({ ...prev, [id]: false }));
    }
  };

  const selesaiPengajuan = async (id, namaUser, platMobil) => {
    try {
      await api.patch(`/pengajuan/kembali/${id}`, { catatan_admin: null, force_complete: false });
      Swal.fire({ icon: "success", title: "Peminjaman Selesai!", text: `Kendaraan ${platMobil} telah dikembalikan.`, timer: 1800, showConfirmButton: false });
      fetchPengajuan();
    } catch (err) {
      const code = err.response?.data?.code;

      if (code === "LAPORAN_BELUM_ADA") {
        const result = await Swal.fire({
          title: "⚠️ Laporan Belum Dikirim!",
          html: `<p style="font-size:13px;color:#374151;margin-bottom:10px"><b>${namaUser}</b> belum mengirim laporan pengembalian.</p>
            <div style="background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:10px;text-align:left;font-size:12px;color:#92400e">
              <b>Disarankan:</b> Minta user membuka MONIK di HP mereka dan kirim laporan pengembalian terlebih dahulu.
            </div>`,
          icon: "warning",
          showCancelButton: true,
          showDenyButton: true,
          confirmButtonText: "🔴 Paksa Selesai",
          denyButtonText: "📱 Tunggu User",
          cancelButtonText: "Batal",
          confirmButtonColor: "#dc2626",
          denyButtonColor: "#0f766e",
        });
        if (result.isConfirmed) {
          const { value: alasan } = await Swal.fire({
            title: "Alasan Paksa Selesai",
            input: "textarea",
            inputLabel: "Alasan kenapa diselesaikan secara manual",
            inputPlaceholder: "Contoh: Kunci sudah diterima, user tidak dapat dihubungi.",
            inputValidator: (v) => !v && "Alasan wajib diisi",
            confirmButtonText: "Proses Sekarang",
            confirmButtonColor: "#dc2626",
            showCancelButton: true,
          });
          if (!alasan) return;
          try {
            await api.patch(`/pengajuan/kembali/${id}`, { catatan_admin: alasan, force_complete: true });
            Swal.fire({ icon: "success", title: "Peminjaman Selesai", confirmButtonColor: "#0f766e" });
            fetchPengajuan();
          } catch (e2) { Swal.fire("Gagal", e2.response?.data?.message || "Error", "error"); }
        }
        return;
      }

      if (code === "LAPORAN_BELUM_VERIFIKASI") {
        const result = await Swal.fire({
          title: "📋 Laporan Belum Diverifikasi",
          html: `<p style="font-size:13px;color:#374151;margin-bottom:10px"><b>${namaUser}</b> sudah mengirim laporan namun belum diverifikasi.</p>
            <div style="background:#dbeafe;border:1px solid #93c5fd;border-radius:8px;padding:10px;text-align:left;font-size:12px;color:#1e40af">
              <b>Disarankan:</b> Verifikasi laporan di halaman <b>Laporan Pengembalian</b> terlebih dahulu.
            </div>`,
          icon: "info",
          showCancelButton: true,
          showDenyButton: true,
          confirmButtonText: "✅ Selesaikan",
          denyButtonText: "📋 Lihat Laporan",
          cancelButtonText: "Batal",
          confirmButtonColor: "#0f766e",
          denyButtonColor: "#3b82f6",
        });
        if (result.isDenied) { window.location.href = "/admin/laporan"; return; }
        if (result.isConfirmed) {
          try {
            await api.patch(`/pengajuan/kembali/${id}`, { catatan_admin: "Diselesaikan sebelum verifikasi laporan.", force_complete: true });
            Swal.fire({ icon: "success", title: "Peminjaman Selesai!", timer: 1800, showConfirmButton: false });
            fetchPengajuan();
          } catch (e2) { Swal.fire("Gagal", e2.response?.data?.message || "Error", "error"); }
        }
        return;
      }
      Swal.fire("Gagal", err.response?.data?.message || "Terjadi kesalahan", "error");
    }
  };

  const filteredData = useMemo(() => {
    return pengajuan.filter((item) => {
      const nama   = item.User?.nama?.toLowerCase()        || "";
      const bidang = item.User?.bidang?.toLowerCase()      || "";
      const plat   = item.Mobil?.plat_nomor?.toLowerCase() || "";
      const alasan = item.alasan?.toLowerCase()            || "";
      const matchSearch =
        nama.includes(search.toLowerCase())   ||
        bidang.includes(search.toLowerCase()) ||
        plat.includes(search.toLowerCase())   ||
        alasan.includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status_pengajuan === filterStatus);
    });
  }, [pengajuan, search, filterStatus]);

  const { sorted, sortConfig, requestSort } = useSort(filteredData, "waktu_pengajuan", "desc");
  const totalPages = Math.ceil(sorted.length / perPage);
  const firstIndex = (page - 1) * perPage;
  const currentData = sorted.slice(firstIndex, firstIndex + perPage);

  const StatusBadge = ({ status }) => {
    const map = {
      diajukan: { cls: "bg-yellow-100 text-yellow-700", label: "Menunggu"  },
      diterima: { cls: "bg-blue-100 text-blue-700",     label: "Disetujui" },
      ditolak:  { cls: "bg-red-100 text-red-700",       label: "Ditolak"   },
      selesai:  { cls: "bg-emerald-100 text-emerald-700", label: "Selesai" },
    };
    const s = map[status] || { cls: "bg-gray-100 text-gray-600", label: status };
    return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${s.cls}`}>{s.label}</span>;
  };

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
          <ClipboardList size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-lg lg:text-xl font-bold text-gray-800">Data Pengajuan</h1>
          <p className="text-xs text-gray-500 hidden sm:block">Monitoring pengajuan peminjaman kendaraan</p>
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
          <input type="text" placeholder="Cari nama, bidang, plat, keperluan..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
        </div>
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          <option value="semua">Semua</option>
          <option value="diajukan">Menunggu</option>
          <option value="diterima">Disetujui</option>
          <option value="selesai">Selesai</option>
          <option value="ditolak">Ditolak</option>
        </select>
        <select value={perPage} onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
          className="border rounded-xl px-2 py-2 text-xs hidden sm:block">
          {[5, 8, 10, 20].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      {/* TABEL */}
      <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto overflow-x-auto">
          <table className="w-full text-xs" style={{ minWidth: "860px" }}>
            <thead className="bg-gray-50 sticky top-0 z-10 border-b">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                <SortTh col="User.nama"        config={sortConfig} onSort={requestSort}>Peminjam</SortTh>
                <SortTh col="Mobil.plat_nomor" config={sortConfig} onSort={requestSort}>Kendaraan</SortTh>
                <SortTh col="alasan"           config={sortConfig} onSort={requestSort}>Keperluan</SortTh>
                <SortTh col="waktu_pengajuan"  config={sortConfig} onSort={requestSort}>Waktu</SortTh>
                <SortTh col="status_pengajuan" config={sortConfig} onSort={requestSort}>Status</SortTh>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Diproses Oleh</th>
                <th className="px-3 py-2.5 text-center text-xs font-semibold text-gray-500">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-3 py-2"><div className="h-3 bg-gray-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-14 text-gray-400">
                  <ClipboardList size={32} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">Tidak ada data</p>
                </td></tr>
              ) : currentData.map((item, i) => {
                const isAktif    = item.status_pengajuan === "diterima";
                const isMenunggu = item.status_pengajuan === "diajukan";
                const isProc     = processing[item.id];
                return (
                  <tr key={item.id} className={`border-b transition ${
                    isAktif    ? "bg-blue-50/40 hover:bg-blue-50/70" :
                    isMenunggu ? "bg-yellow-50/30 hover:bg-yellow-50/60" : "hover:bg-gray-50"
                  }`}>
                    <td className="px-3 py-2.5 text-gray-400">
                      <div className="flex items-center gap-1">
                        {isAktif && <Pin size={10} className="text-blue-400" />}
                        {firstIndex + i + 1}
                      </div>
                    </td>

                    {/* ✅ Kolom Peminjam: nama + bidang */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-start gap-1.5">
                        <User size={11} className="text-gray-300 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-gray-800">{item.User?.nama || "-"}</p>
                          {item.User?.bidang && (
                            <p className="text-[10px] text-teal-600">{item.User.bidang}</p>
                          )}
                          {isAktif && <p className="text-[10px] text-blue-500">Sedang meminjam</p>}
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-start gap-1.5">
                        <Car size={11} className="text-gray-300 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-gray-700">{item.Mobil?.plat_nomor || "-"}</p>
                          <p className="text-gray-400">{item.Mobil?.tipe_mobil || ""}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 max-w-[130px]">
                      <p className="truncate text-gray-600">{item.alasan || "-"}</p>
                      {item.catatan_admin && (
                        <p className="text-[10px] text-blue-500 truncate mt-0.5">Catatan: {item.catatan_admin}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{formatWaktuShort(item.waktu_pengajuan)}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={item.status_pengajuan} /></td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {item.diproses_oleh ? (
                        <div>
                          <p className="font-semibold text-gray-700 text-[11px]">{item.diproses_oleh}</p>
                          <p className="text-gray-400 text-[10px]">{item.diproses_oleh_role}</p>
                        </div>
                      ) : <span className="text-gray-300">—</span>}
                    </td>

                    {/* ACTION */}
                    <td className="px-3 py-2.5">
                      {isAktif ? (
                        <button onClick={() => selesaiPengajuan(item.id, item.User?.nama || "User", item.Mobil?.plat_nomor || "kendaraan")}
                          className="inline-flex items-center gap-1.5 text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold transition hover:opacity-90"
                          style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
                          <CheckCircle size={12} />Selesai
                        </button>
                      ) : isMenunggu ? (
                        <div className="space-y-1.5">
                          <textarea
                            rows={1}
                            placeholder="Catatan (opsional)..."
                            value={catatan[item.id] || ""}
                            onChange={(e) => setCatatan((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            className="w-full border rounded-lg px-2 py-1 text-[10px] outline-none focus:ring-1 focus:ring-teal-400 resize-none placeholder:text-gray-300 min-w-[130px]"
                            disabled={isProc}
                          />
                          <div className="flex gap-1">
                            <button onClick={() => prosesPengajuan(item.id, "diterima")} disabled={isProc}
                              className="flex-1 inline-flex items-center justify-center gap-1 text-white px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-50">
                              <CheckCircle size={11} />Setujui
                            </button>
                            <button onClick={() => prosesPengajuan(item.id, "ditolak")} disabled={isProc}
                              className="flex-1 inline-flex items-center justify-center gap-1 text-white px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-red-600 hover:bg-red-700 transition disabled:opacity-50">
                              <XCircle size={11} />Tolak
                            </button>
                          </div>
                        </div>
                      ) : item.status_pengajuan === "selesai" ? (
                        <span className="text-emerald-600 font-semibold text-[11px] flex items-center gap-1">
                          <CheckCheck size={11} />Selesai
                        </span>
                      ) : (
                        <span className="text-red-500 font-semibold text-[11px]">✕ Ditolak</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex items-center justify-between px-3 py-2 border-t bg-gray-50 text-xs text-gray-500">
          <span className="hidden sm:block">{sorted.length > 0 ? `${firstIndex + 1}–${Math.min(firstIndex + perPage, sorted.length)} dari ${sorted.length}` : "Tidak ada data"}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1} className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">← Prev</button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
              const p = totalPages <= 3 ? i + 1 : Math.max(1, Math.min(page - 1, totalPages - 2)) + i;
              return <button key={p} onClick={() => setPage(p)} className={`w-7 h-7 rounded-lg font-medium text-[11px] ${page === p ? "text-white" : "border text-gray-600"}`} style={page === p ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>{p}</button>;
            })}
            <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages || !totalPages} className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}