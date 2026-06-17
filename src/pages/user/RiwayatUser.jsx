// pages/user/RiwayatUser.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { History, Search, Car, FileText, CheckCheck, XCircle, Clock3 } from "lucide-react";
import { formatWaktuShort, hitungDurasi } from "../../utils/formatWaktu";
import { useSort } from "../../hooks/useSort";

function SortIcon({ col, config }) {
  if (!config || config.key !== col)
    return <span className="ml-1 text-[10px] text-gray-300 inline-flex flex-col leading-[6px]"><span>▲</span><span>▼</span></span>;
  return <span className="ml-1 text-[10px] font-bold" style={{ color: "#0f766e" }}>{config.direction === "asc" ? "▲" : "▼"}</span>;
}

function SortTh({ col, config, onSort, children }) {
  const active = config?.key === col;
  return (
    <th onClick={() => onSort(col)}
      className={`px-3 py-2.5 text-left text-xs font-semibold cursor-pointer select-none whitespace-nowrap transition ${
        active ? "text-teal-700 bg-teal-50" : "text-gray-500 hover:bg-gray-100"
      }`}>
      {children}<SortIcon col={col} config={config} />
    </th>
  );
}

export default function RiwayatUser() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get("/pengajuan/user/me")
      .then((res) => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchSearch =
        item.Mobil?.plat_nomor?.toLowerCase().includes(search.toLowerCase()) ||
        item.Mobil?.tipe_mobil?.toLowerCase().includes(search.toLowerCase()) ||
        item.alasan?.toLowerCase().includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status_pengajuan === filterStatus);
    });
  }, [data, search, filterStatus]);

  const { sorted, sortConfig, requestSort } = useSort(filteredData, "waktu_pengajuan", "desc");
  const totalPages = Math.ceil(sorted.length / perPage);
  const firstIndex = (page - 1) * perPage;
  const currentData = sorted.slice(firstIndex, firstIndex + perPage);

  const StatusBadge = ({ status }) => {
    const map = {
      selesai:  { cls: "bg-emerald-100 text-emerald-700", label: "Selesai",  icon: <CheckCheck size={10} /> },
      ditolak:  { cls: "bg-red-100 text-red-700",         label: "Ditolak",  icon: <XCircle size={10} /> },
      diterima: { cls: "bg-blue-100 text-blue-700",       label: "Diterima", icon: null },
      diajukan: { cls: "bg-yellow-100 text-yellow-700",   label: "Menunggu", icon: <Clock3 size={10} /> },
    };
    const s = map[status] || { cls: "bg-gray-100 text-gray-600", label: status, icon: null };
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${s.cls}`}>
        {s.icon}{s.label}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
          <History size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-lg lg:text-xl font-bold text-gray-800">Riwayat Peminjaman</h1>
          <p className="text-xs text-gray-500 hidden sm:block">Histori seluruh pengajuan kendaraan</p>
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
          <input type="text" placeholder="Cari plat, tipe, keperluan..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
        </div>
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border rounded-xl px-2 py-2 text-xs lg:text-sm">
          <option value="semua">Semua</option>
          <option value="selesai">Selesai</option>
          <option value="ditolak">Ditolak</option>
          <option value="diterima">Diterima</option>
          <option value="diajukan">Menunggu</option>
        </select>
      </div>

      {/* TABEL — ✅ overflow-x-auto */}
      <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto overflow-x-auto">
          <table className="w-full text-xs" style={{ minWidth: "580px" }}>
            <thead className="bg-gray-50 sticky top-0 z-10 border-b">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                <SortTh col="Mobil.tipe_mobil" config={sortConfig} onSort={requestSort}>Mobil</SortTh>
                <SortTh col="alasan"           config={sortConfig} onSort={requestSort}>Keperluan</SortTh>
                <SortTh col="waktu_pengajuan"  config={sortConfig} onSort={requestSort}>Mulai Pinjam</SortTh>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Dikembalikan</th>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Durasi</th>
                <SortTh col="status_pengajuan" config={sortConfig} onSort={requestSort}>Status</SortTh>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-3 py-2"><div className="h-3 bg-gray-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-14 text-gray-400">
                  <History size={32} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">Belum ada riwayat peminjaman</p>
                </td></tr>
              ) : currentData.map((item, i) => {
                const waktuMulai   = item.waktu_pengajuan;
                const waktuKembali = item.RiwayatPeminjaman?.waktu_kembali || null;
                const isAktif      = item.status_pengajuan === "diterima";
                const isSelesai    = item.status_pengajuan === "selesai";
                return (
                  <tr key={item.id} className={`border-b transition ${isAktif ? "bg-blue-50/30" : "hover:bg-gray-50"}`}>
                    <td className="px-3 py-2.5 text-gray-400">{firstIndex + i + 1}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-start gap-1.5">
                        <Car size={10} className="text-gray-300 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-gray-800">{item.Mobil?.tipe_mobil || "-"}</p>
                          <p className="text-gray-400">{item.Mobil?.plat_nomor || "-"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 max-w-[120px]">
                      <p className="truncate text-gray-600">{item.alasan || "-"}</p>
                    </td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{formatWaktuShort(waktuMulai)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {isSelesai
                        ? <span className="text-gray-500">{formatWaktuShort(waktuKembali)}</span>
                        : isAktif
                        ? <span className="text-blue-400 italic text-[10px]">Berjalan...</span>
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {isSelesai
                        ? <span className="font-semibold text-teal-700">{hitungDurasi(waktuMulai, waktuKembali)}</span>
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-3 py-2.5"><StatusBadge status={item.status_pengajuan} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex items-center justify-between px-3 py-2 border-t bg-gray-50 text-xs text-gray-500">
          <span className="text-[11px]">{sorted.length} riwayat</span>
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