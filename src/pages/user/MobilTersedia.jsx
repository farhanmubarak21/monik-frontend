// pages/user/MobilTersedia.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { Car, Send, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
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
      className={`px-3 py-2.5 text-left text-xs font-semibold cursor-pointer select-none whitespace-nowrap transition ${active ? "text-teal-700 bg-teal-50" : "text-gray-500 hover:bg-gray-100"}`}>
      {children}<SortIcon col={col} config={config} />
    </th>
  );
}

export default function MobilTersedia() {
  const [mobil,        setMobil]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [perPage,      setPerPage]      = useState(50);
  const [page,         setPage]         = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/mobil")
      .then((res) => setMobil(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return mobil.filter((item) => {
      const matchSearch =
        item.plat_nomor?.toLowerCase().includes(search.toLowerCase()) ||
        item.tipe_mobil?.toLowerCase().includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status === filterStatus);
    });
  }, [mobil, search, filterStatus]);

  const { sorted, sortConfig, requestSort } = useSort(filtered, "tipe_mobil", "asc");
  const totalPages = Math.ceil(sorted.length / perPage);
  const firstIndex = (page - 1) * perPage;
  const currentData = sorted.slice(firstIndex, firstIndex + perPage);

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
          <Car size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-lg lg:text-xl font-bold text-gray-800">Kendaraan Tersedia</h1>
          <p className="text-xs text-gray-500 hidden sm:block">Pilih kendaraan untuk diajukan peminjaman</p>
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Cari tipe kendaraan atau plat nomor..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          <option value="semua">Semua Status</option>
          <option value="tersedia">Tersedia</option>
          <option value="terpakai">Terpakai</option>
        </select>
      </div>

      {/* TABEL */}
      <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto overflow-x-auto">
          <table className="w-full text-xs" style={{ minWidth: "400px" }}>
            <thead className="bg-gray-50 sticky top-0 z-10 border-b">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                <SortTh col="tipe_mobil" config={sortConfig} onSort={requestSort}>Tipe Kendaraan</SortTh>
                <SortTh col="plat_nomor" config={sortConfig} onSort={requestSort}>Plat Nomor</SortTh>
                <SortTh col="status"     config={sortConfig} onSort={requestSort}>Status</SortTh>
                <th className="px-3 py-2.5 text-center text-xs font-semibold text-gray-500">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <td key={j} className="px-3 py-2"><div className="h-3 bg-gray-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">
                    <Car size={32} className="mx-auto mb-2 text-gray-200" />
                    <p className="text-sm">Tidak ada kendaraan ditemukan</p>
                  </td>
                </tr>
              ) : currentData.map((item, i) => (
                <tr key={item.id} className={`border-b transition ${item.status === "tersedia" ? "hover:bg-teal-50/30" : "bg-gray-50/50"}`}>
                  <td className="px-3 py-2.5 text-gray-400">{firstIndex + i + 1}</td>
                  <td className="px-3 py-2.5 font-semibold text-gray-800 whitespace-nowrap">{item.tipe_mobil}</td>
                  <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">{item.plat_nomor}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] whitespace-nowrap ${
                      item.status === "tersedia" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}>
                      {item.status === "tersedia" ? "tersedia" : "terpakai"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      disabled={item.status !== "tersedia"}
                      onClick={() => navigate(`/user/pengajuan/${item.id}`)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-white font-semibold text-[11px] transition ${
                        item.status !== "tersedia"
                          ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                          : "hover:opacity-90"
                      }`}
                      style={item.status === "tersedia" ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>
                      <Send size={11} />
                      Ajukan
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex items-center justify-between px-3 py-2 border-t bg-gray-50 text-xs text-gray-500">
          <span className="text-[11px]">{sorted.length} kendaraan</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">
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
              disabled={page === totalPages || !totalPages}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">
              Next →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}