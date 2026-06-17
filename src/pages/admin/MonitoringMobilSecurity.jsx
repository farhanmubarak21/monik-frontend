// pages/admin/MonitoringMobilSecurity.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { Car, Search, User, ShieldCheck } from "lucide-react";
import { formatWaktuShort } from "../../utils/formatWaktu";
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

export default function MonitoringMobilSecurity() {
  const [mobil,        setMobil]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [perPage,      setPerPage]      = useState(50);
  const [page,         setPage]         = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      try {

        const [mobilRes, pengajuanRes] = await Promise.all([
          api.get("/mobil"),
          api.get("/pengajuan"),
        ]);

        const mobilList     = mobilRes.data.data     || [];
        const pengajuanList = pengajuanRes.data.data || [];

        // Ambil pengajuan yang statusnya "diterima" (sedang aktif)
        const aktifMap = {};
        pengajuanList
          .filter((p) => p.status_pengajuan === "diterima")
          .forEach((p) => {
            aktifMap[p.mobil_id] = {
              nama_user:   p.User?.nama   || null,
              bidang_user: p.User?.bidang || null,
              waktu_pinjam: p.waktu_pengajuan || null,
            };
          });

        // Gabungkan data mobil + data pengguna aktif
        const merged = mobilList.map((m) => ({
          ...m,
          nama_user:   aktifMap[m.id]?.nama_user   || null,
          bidang_user: aktifMap[m.id]?.bidang_user || null,
          waktu_pinjam: aktifMap[m.id]?.waktu_pinjam || null,
        }));

        setMobil(merged);
      } catch (err) {
        console.error("Gagal ambil data kendaraan:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredData = useMemo(() => {
    return mobil.filter((item) => {
      const matchSearch =
        item.plat_nomor?.toLowerCase().includes(search.toLowerCase())  ||
        item.tipe_mobil?.toLowerCase().includes(search.toLowerCase())  ||
        item.nama_user?.toLowerCase().includes(search.toLowerCase())   ||
        item.bidang_user?.toLowerCase().includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status === filterStatus);
    });
  }, [mobil, search, filterStatus]);

  const { sorted, sortConfig, requestSort } = useSort(filteredData, "plat_nomor", "asc");
  const totalPages = Math.ceil(sorted.length / perPage);
  const firstIndex = (page - 1) * perPage;
  const currentData = sorted.slice(firstIndex, firstIndex + perPage);

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <Car size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Monitoring Kendaraan</h1>
            <p className="text-xs text-gray-500 hidden sm:block">Data kendaraan operasional PLN UP3 Pekanbaru</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-purple-50 border border-purple-200 rounded-xl px-3 py-1.5">
          <ShieldCheck size={13} className="text-purple-600" />
          <span className="text-[10px] font-semibold text-purple-600">Lihat Saja</span>
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
          <input type="text" placeholder="Cari plat, tipe, nama, bidang..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
        </div>
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          <option value="semua">Semua</option>
          <option value="tersedia">Tersedia</option>
          <option value="terpakai">Terpakai</option>
         
        </select>
      </div>

      {/* TABEL */}
      <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto overflow-x-auto">
          <table className="w-full text-xs" style={{ minWidth: "640px" }}>
            <thead className="bg-gray-50 sticky top-0 z-10 border-b">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                <SortTh col="tipe_mobil"   config={sortConfig} onSort={requestSort}>Kendaraan</SortTh>
                <SortTh col="status"       config={sortConfig} onSort={requestSort}>Status</SortTh>
                <SortTh col="nama_user"    config={sortConfig} onSort={requestSort}>Pengguna</SortTh>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Bidang</th>
                <SortTh col="waktu_pinjam" config={sortConfig} onSort={requestSort}>Waktu Pinjam</SortTh>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j} className="px-3 py-2"><div className="h-3 bg-gray-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-14 text-gray-400">
                  <Car size={32} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">Data tidak ditemukan</p>
                </td></tr>
              ) : currentData.map((item, i) => (
                <tr key={item.id} className={`border-b hover:bg-gray-50 transition ${item.status === "terpakai" ? "bg-red-50/20" : ""}`}>
                  <td className="px-3 py-2.5 text-gray-400">{firstIndex + i + 1}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="font-semibold text-gray-800">{item.plat_nomor}</div>
                    <div className="text-gray-400">{item.tipe_mobil}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] whitespace-nowrap ${
                      item.status === "tersedia"    ? "bg-emerald-100 text-emerald-700" :
                      item.status === "maintenance" ? "bg-orange-100 text-orange-700"  :
                                                      "bg-red-100 text-red-700"
                    }`}>
                      {item.status === "tersedia" ? "tersedia" : item.status === "terpakai" ? "terpakai" : "Maintenance"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-1 text-gray-600">
                      <User size={11} className="text-gray-300 flex-shrink-0" />
                      {item.nama_user || <span className="text-gray-300">—</span>}
                    </div>
                  </td>
                  {/* Bidang */}
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {item.bidang_user
                      ? <span className="text-xs text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">{item.bidang_user}</span>
                      : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">
                    {formatWaktuShort(item.waktu_pinjam)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex items-center justify-between px-3 py-2 border-t bg-gray-50 text-xs text-gray-500">
          <span className="hidden sm:block">
            {sorted.length > 0
              ? `${firstIndex + 1}–${Math.min(firstIndex + perPage, sorted.length)} dari ${sorted.length} kendaraan`
              : "Tidak ada data"}
          </span>
          <span className="sm:hidden text-[10px]">{sorted.length} kendaraan</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">← Prev</button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
              const p = totalPages <= 3 ? i + 1 : Math.max(1, Math.min(page - 1, totalPages - 2)) + i;
              return <button key={p} onClick={() => setPage(p)}
                className={`w-7 h-7 rounded-lg font-medium text-[11px] ${page === p ? "text-white" : "border text-gray-600"}`}
                style={page === p ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>{p}</button>;
            })}
            <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages || !totalPages}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}