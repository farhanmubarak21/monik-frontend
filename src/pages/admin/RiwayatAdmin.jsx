// pages/admin/RiwayatAdmin.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import { History, Search, User, Car, Download, FileText, ShieldCheck, AlertTriangle, X, Calendar } from "lucide-react";
import { formatWaktuShort, hitungDurasi } from "../../utils/formatWaktu";
import { useSort } from "../../hooks/useSort";

const BULAN_NAMES = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

function getBulanOptions() {
  const now  = new Date();
  const opts = [];
  opts.push({ label: "Semua Data", month: -1, year: -1 });
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    opts.push({ label: `${BULAN_NAMES[d.getMonth()]} ${d.getFullYear()}`, month: d.getMonth(), year: d.getFullYear() });
  }
  return opts;
}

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

export default function RiwayatAdmin() {
  const [riwayat,      setRiwayat]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [exporting,    setExporting]    = useState(false);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [perPage,      setPerPage]      = useState(10);
  const [page,         setPage]         = useState(1);
  const [bulanIdx,     setBulanIdx]     = useState(1); // default: bulan ini
  const [bannerDismiss, setBannerDismiss] = useState(false);

  const bulanOptions  = useMemo(() => getBulanOptions(), []);
  const bulanDipilih  = bulanOptions[bulanIdx];

  const hariIni        = new Date().getDate();
  const bulanIniLabel  = `${BULAN_NAMES[new Date().getMonth()]} ${new Date().getFullYear()}`;
  const tampilkanBanner = hariIni >= 25 && !bannerDismiss;

  useEffect(() => {
    api.get("/riwayat")
      .then((res) => setRiwayat(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Reset page saat filter bulan berubah
  useEffect(() => { setPage(1); }, [bulanIdx]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res   = await fetch(
        `${import.meta.env.VITE_API_URL?.replace("/api","") || "https://monik-backend-production.up.railway.app"}/api/riwayat/export`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("Gagal export");
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href  = url;
    
      const namaFile = bulanDipilih.month >= 0
        ? `riwayat-${BULAN_NAMES[bulanDipilih.month].toLowerCase()}-${bulanDipilih.year}.xlsx`
        : `riwayat-peminjaman-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.download = namaFile;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Gagal mengunduh file. Pastikan server berjalan.");
    } finally {
      setExporting(false);
    }
  };

  
  const filteredData = useMemo(() => {
    return riwayat.filter((item) => {
      // Filter bulan
      if (bulanDipilih.month >= 0) {
        const tgl = item.waktu_kembali || item.waktu_pakai;
        if (!tgl) return false;
        const d = new Date(tgl);
        if (d.getMonth() !== bulanDipilih.month || d.getFullYear() !== bulanDipilih.year) return false;
      }
      // Filter search
      const matchSearch =
        item.nama_user?.toLowerCase().includes(search.toLowerCase())     ||
        item.bidang_user?.toLowerCase().includes(search.toLowerCase())   ||
        item.plat_nomor?.toLowerCase().includes(search.toLowerCase())    ||
        item.tipe_mobil?.toLowerCase().includes(search.toLowerCase())    ||
        item.keperluan?.toLowerCase().includes(search.toLowerCase())     ||
        item.diproses_oleh?.toLowerCase().includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status_kembali === filterStatus);
    });
  }, [riwayat, search, filterStatus, bulanDipilih]);

  const { sorted, sortConfig, requestSort } = useSort(filteredData, "waktu_kembali", "desc");
  const totalPages = Math.ceil(sorted.length / perPage);
  const firstIndex = (page - 1) * perPage;
  const currentData = sorted.slice(firstIndex, firstIndex + perPage);

  // Hitung data bulan ini untuk banner
  const databulanIni = useMemo(() => {
    const bln = new Date().getMonth();
    const thn = new Date().getFullYear();
    return riwayat.filter((item) => {
      const tgl = item.waktu_kembali || item.waktu_pakai;
      if (!tgl) return false;
      const d = new Date(tgl);
      return d.getMonth() === bln && d.getFullYear() === thn;
    }).length;
  }, [riwayat]);

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

     
      {tampilkanBanner && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 shadow-sm">
          <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800">
              ⚠️ Rekap {bulanIniLabel} belum diexport!
            </p>
            <p className="text-xs text-amber-700 mt-0.5">
              Ada <span className="font-bold">{databulanIni} data peminjaman</span> bulan ini.
              Export sekarang sebelum bulan berganti agar rekap tersimpan.
            </p>
            <button
              onClick={() => { setBulanIdx(1); handleExport(); }}
              className="mt-2 inline-flex items-center gap-1.5 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition hover:opacity-90"
              style={{ background: "linear-gradient(to right,#d97706,#f59e0b)" }}>
              <Download size={12} />
              Export Rekap {bulanIniLabel}
            </button>
          </div>
          <button
            onClick={() => setBannerDismiss(true)}
            className="text-amber-400 hover:text-amber-600 flex-shrink-0 p-1 transition">
            <X size={15} />
          </button>
        </div>
      )}

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <History size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Riwayat Peminjaman</h1>
            <p className="text-xs text-gray-500 hidden sm:block">Histori penggunaan kendaraan operasional</p>
          </div>
        </div>
        
        <button onClick={handleExport} disabled={exporting}
          className="flex items-center gap-2 text-white px-3 lg:px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold shadow transition hover:opacity-90 disabled:opacity-60"
          style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
          <Download size={14} />
          <span className="hidden sm:inline">
            {exporting ? "Mengunduh..." : bulanDipilih.month >= 0 ? `Export ${bulanDipilih.label}` : "Export Semua"}
          </span>
          <span className="sm:hidden">Excel</span>
        </button>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
          <input type="text" placeholder="Cari nama, bidang, plat, keperluan..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
        </div>

        
        <div className="flex items-center gap-1.5 border rounded-xl px-2 py-1.5 bg-white">
          <Calendar size={13} className="text-teal-600 flex-shrink-0" />
          <select
            value={bulanIdx}
            onChange={(e) => { setBulanIdx(parseInt(e.target.value)); setPage(1); }}
            className="text-xs outline-none bg-transparent font-medium text-gray-700">
            {bulanOptions.map((opt, i) => (
              <option key={i} value={i}>{opt.label}{i === 1 ? " (Bulan ini)" : ""}</option>
            ))}
          </select>
        </div>

        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          <option value="semua">Semua Status</option>
          <option value="kembali">Sudah Kembali</option>
        </select>
        <select value={perPage} onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
          className="border rounded-xl px-2 py-2 text-xs hidden sm:block">
          {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      {/* INFO FILTER BULAN */}
      {bulanDipilih.month >= 0 && !loading && (
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs text-gray-400">
            Menampilkan <span className="font-semibold text-teal-700">{sorted.length} data</span> peminjaman
            bulan <span className="font-semibold text-gray-700">{bulanDipilih.label}</span>
          </span>
          {bulanIdx !== 0 && (
            <button onClick={() => { setBulanIdx(0); setPage(1); }}
              className="text-[10px] text-gray-400 hover:text-gray-600 underline">
              Lihat semua
            </button>
          )}
        </div>
      )}

      {/* TABEL */}
      <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto overflow-x-auto">
          <table className="w-full text-xs" style={{ minWidth: "980px" }}>
            <thead className="bg-gray-50 sticky top-0 z-10 border-b">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                <SortTh col="nama_user"      config={sortConfig} onSort={requestSort}>Peminjam</SortTh>
                <SortTh col="plat_nomor"     config={sortConfig} onSort={requestSort}>Kendaraan</SortTh>
                <SortTh col="waktu_pakai"    config={sortConfig} onSort={requestSort}>Waktu Pinjam</SortTh>
                <SortTh col="waktu_kembali"  config={sortConfig} onSort={requestSort}>Waktu Kembali</SortTh>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Durasi</th>
                <SortTh col="status_kembali" config={sortConfig} onSort={requestSort}>Status</SortTh>
                <SortTh col="keperluan"      config={sortConfig} onSort={requestSort}>Keperluan</SortTh>
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Diproses Oleh</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b animate-pulse">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-3 py-2"><div className="h-3 bg-gray-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-14 text-gray-400">
                  <History size={32} className="mx-auto mb-2 text-gray-200" />
                  <p className="text-sm">
                    {bulanDipilih.month >= 0
                      ? `Belum ada data peminjaman di ${bulanDipilih.label}`
                      : "Belum ada riwayat peminjaman"}
                  </p>
                </td></tr>
              ) : currentData.map((item, i) => (
                <tr key={item.id} className="border-b hover:bg-gray-50 transition">
                  <td className="px-3 py-2.5 text-gray-400">{firstIndex + i + 1}</td>

                  {/* Peminjam + bidang */}
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-start gap-1.5">
                      <User size={10} className="text-gray-300 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-gray-800">{item.nama_user}</p>
                        {item.bidang_user && item.bidang_user !== "-" && (
                          <p className="text-[10px] text-teal-600">{item.bidang_user}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-start gap-1.5">
                      <Car size={10} className="text-gray-300 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-gray-800">{item.plat_nomor}</p>
                        <p className="text-gray-400">{item.tipe_mobil}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{formatWaktuShort(item.waktu_pakai)}</td>
                  <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{formatWaktuShort(item.waktu_kembali)}</td>

                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="font-semibold text-teal-700">{hitungDurasi(item.waktu_pakai, item.waktu_kembali)}</span>
                  </td>

                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] whitespace-nowrap ${
                      item.status_kembali === "kembali" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}>
                      {item.status_kembali === "kembali" ? "Sudah Kembali" : item.status_kembali}
                    </span>
                  </td>

                  <td className="px-3 py-2.5 max-w-[150px]">
                    <div className="flex items-start gap-1">
                      <FileText size={10} className="text-gray-300 flex-shrink-0 mt-0.5" />
                      <p className="truncate text-gray-600">{item.keperluan || item.alasan || "-"}</p>
                    </div>
                  </td>

                  <td className="px-3 py-2.5 min-w-[160px]">
                    {item.diproses_oleh ? (
                      <div>
                        <div className="flex items-center gap-1 mb-0.5">
                          <ShieldCheck size={10} className={
                            item.diproses_oleh_role === "Admin Security"
                              ? "text-purple-500 flex-shrink-0"
                              : "text-blue-500 flex-shrink-0"
                          } />
                          <p className="font-semibold text-gray-800 text-[11px] whitespace-nowrap">{item.diproses_oleh}</p>
                        </div>
                        <p className={`text-[10px] mb-0.5 ${
                          item.diproses_oleh_role === "Admin Security" ? "text-purple-500" : "text-blue-500"
                        }`}>
                          {item.diproses_oleh_role || "-"}
                        </p>
                        {item.catatan_admin && (
                          <p className="text-[10px] text-gray-400 italic leading-relaxed">
                            "{item.catatan_admin}"
                          </p>
                        )}
                      </div>
                    ) : <span className="text-gray-300">—</span>}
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
              ? `${firstIndex + 1}–${Math.min(firstIndex + perPage, sorted.length)} dari ${sorted.length} data${bulanDipilih.month >= 0 ? ` · ${bulanDipilih.label}` : ""}`
              : "Tidak ada data"}
          </span>
          <span className="sm:hidden text-[10px]">{sorted.length} data</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">← Prev</button>
            {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
              const p = totalPages <= 3 ? i + 1 : Math.max(1, Math.min(page - 1, totalPages - 2)) + i;
              return (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-7 h-7 rounded-lg font-medium text-[11px] ${page === p ? "text-white" : "border text-gray-600"}`}
                  style={page === p ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>{p}</button>
              );
            })}
            <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages || !totalPages}
              className="px-2 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 text-[11px]">Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}