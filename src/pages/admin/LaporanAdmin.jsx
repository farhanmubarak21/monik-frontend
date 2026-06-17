// pages/admin/LaporanAdmin.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import Swal from "sweetalert2";
import {
  ClipboardCheck, CheckCircle, AlertTriangle,
  Clock3, Image, Gauge, Car, Receipt,
  X, ZoomIn, Search,
} from "lucide-react";
import { formatWaktu } from "../../utils/formatWaktu";

const BASE_URL = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:5000";

function VerifikasiBadge({ status }) {
  const map = {
    menunggu:     { cls: "bg-yellow-100 text-yellow-700",   label: "Menunggu",     icon: <Clock3 size={11} /> },
    diverifikasi: { cls: "bg-emerald-100 text-emerald-700", label: "Diverifikasi", icon: <CheckCircle size={11} /> },
    bermasalah:   { cls: "bg-red-100 text-red-700",         label: "Bermasalah",   icon: <AlertTriangle size={11} /> },
  };
  const s = map[status] || { cls: "bg-gray-100 text-gray-600", label: status, icon: null };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.cls}`}>
      {s.icon}{s.label}
    </span>
  );
}

function FotoModal({ url, onClose }) {
  if (!url) return null;
  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-3 -right-3 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow z-10">
          <X size={16} />
        </button>
        <img src={url} alt="preview" className="w-full rounded-2xl shadow-xl object-contain max-h-[80vh]" />
      </div>
    </div>
  );
}

function FotoThumb({ filename, label }) {
  const [modalUrl, setModalUrl] = useState(null);
  if (!filename) {
    return (
      <div className="flex flex-col items-center gap-1">
        <div className="w-16 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
          <Image size={14} className="text-gray-300" />
        </div>
        <p className="text-[10px] text-gray-400">{label}</p>
      </div>
    );
  }
  const isPdf = filename.endsWith(".pdf");
  const url   = `${BASE_URL}/uploads/${filename}`;
  return (
    <>
      {modalUrl && <FotoModal url={modalUrl} onClose={() => setModalUrl(null)} />}
      <div className="flex flex-col items-center gap-1">
        {isPdf ? (
          <a href={url} target="_blank" rel="noreferrer"
            className="w-16 h-12 bg-red-50 border border-red-200 rounded-lg flex flex-col items-center justify-center hover:bg-red-100 transition cursor-pointer">
            <Receipt size={14} className="text-red-400" />
            <span className="text-[9px] text-red-400 mt-0.5">PDF</span>
          </a>
        ) : (
          <div onClick={() => setModalUrl(url)}
            className="w-16 h-12 rounded-lg overflow-hidden border cursor-pointer hover:opacity-80 transition relative group">
            <img src={url} alt={label} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
              <ZoomIn size={12} className="text-white" />
            </div>
          </div>
        )}
        <p className="text-[10px] text-gray-500">{label}</p>
      </div>
    </>
  );
}

export default function LaporanAdmin() {
  const [laporan,      setLaporan]      = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filterStatus, setFilterStatus] = useState("semua");
  const [search,       setSearch]       = useState("");
  const [perPage,      setPerPage]      = useState(5);
  const [page,         setPage]         = useState(1);

  const fetchLaporan = async () => {
    try {
      const res = await api.get("/laporan");
      setLaporan(res.data.data);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLaporan(); }, []);

  const handleVerifikasi = async (id, status) => {
    const { value: catatan } = await Swal.fire({
      title: status === "diverifikasi" ? "✅ Verifikasi Laporan" : "⚠️ Tandai Bermasalah",
      input: "textarea",
      inputLabel: "Catatan (opsional)",
      inputPlaceholder: status === "diverifikasi"
        ? "Contoh: Kondisi kendaraan baik, angka KM sesuai."
        : "Contoh: Foto BBM tidak terbaca, harap kirim ulang.",
      icon: status === "diverifikasi" ? "question" : "warning",
      showCancelButton: true,
      confirmButtonText: status === "diverifikasi" ? "Ya, Verifikasi" : "Ya, Tandai",
      cancelButtonText: "Batal",
      confirmButtonColor: status === "diverifikasi" ? "#0f766e" : "#dc2626",
    });
    if (catatan === undefined) return;
    try {
      await api.patch(`/laporan/${id}/verifikasi`, {
        status_verifikasi: status,
        catatan_admin: catatan || null,
      });
      Swal.fire({ icon: "success", title: status === "diverifikasi" ? "Laporan diverifikasi!" : "Ditandai bermasalah", timer: 1500, showConfirmButton: false });
      fetchLaporan();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Terjadi kesalahan", "error");
    }
  };

  const filteredData = useMemo(() => {
    return laporan.filter((item) => {
      const nama    = item.User?.nama?.toLowerCase()                   || "";
      const bidang  = item.User?.bidang?.toLowerCase()                 || "";
      const plat    = item.Pengajuan?.Mobil?.plat_nomor?.toLowerCase() || "";
      const tipe    = item.Pengajuan?.Mobil?.tipe_mobil?.toLowerCase() || "";
      const kondisi = item.kondisi?.toLowerCase()                      || "";
      const matchSearch =
        nama.includes(search.toLowerCase())    ||
        bidang.includes(search.toLowerCase())  ||
        plat.includes(search.toLowerCase())    ||
        tipe.includes(search.toLowerCase())    ||
        kondisi.includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status_verifikasi === filterStatus);
    });
  }, [laporan, search, filterStatus]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const order = { menunggu: 0, bermasalah: 1, diverifikasi: 2 };
      const diff  = (order[a.status_verifikasi] ?? 3) - (order[b.status_verifikasi] ?? 3);
      if (diff !== 0) return diff;
      return new Date(b.waktu_laporan) - new Date(a.waktu_laporan);
    });
  }, [filteredData]);

  const totalPages  = Math.ceil(sortedData.length / perPage);
  const firstIndex  = (page - 1) * perPage;
  const currentData = sortedData.slice(firstIndex, firstIndex + perPage);

  return (
    <div className="space-y-3">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <ClipboardCheck size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Laporan Pengembalian</h1>
            <p className="text-xs text-gray-500 hidden sm:block">Verifikasi laporan foto KM dan BBM dari user</p>
          </div>
        </div>
        <select value={perPage} onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          {[3, 5, 10, 20].map((n) => <option key={n} value={n}>{n} data</option>)}
        </select>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
          <input type="text" placeholder="Cari nama, bidang, plat, kondisi..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
        </div>
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
          <option value="semua">Semua Status</option>
          <option value="menunggu">Menunggu</option>
          <option value="diverifikasi">Diverifikasi</option>
          <option value="bermasalah">Bermasalah</option>
        </select>
      </div>

      {(search || filterStatus !== "semua") && !loading && (
        <p className="text-xs text-gray-400">
          Menampilkan <span className="font-semibold text-gray-600">{filteredData.length}</span> laporan
          {search && <> untuk "<span className="font-semibold text-gray-600">{search}</span>"</>}
        </p>
      )}

      {/* LIST LAPORAN */}
      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border p-5 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2 mb-4" />
              <div className="flex gap-3">
                {[1, 2, 3].map((j) => <div key={j} className="w-16 h-12 bg-gray-100 rounded-lg" />)}
              </div>
            </div>
          ))
        ) : currentData.length === 0 ? (
          <div className="bg-white rounded-xl border p-12 text-center">
            <ClipboardCheck size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium text-sm">
              {search || filterStatus !== "semua" ? "Tidak ada laporan yang sesuai filter" : "Belum ada laporan pengembalian"}
            </p>
            {(search || filterStatus !== "semua") && (
              <button onClick={() => { setSearch(""); setFilterStatus("semua"); setPage(1); }}
                className="mt-3 px-4 py-2 bg-gray-100 rounded-xl text-sm text-gray-600 hover:bg-gray-200 transition">
                Reset Filter
              </button>
            )}
          </div>
        ) : currentData.map((item) => (
          <div key={item.id}
            className={`bg-white rounded-xl border p-4 lg:p-5 transition hover:shadow-md ${
              item.status_verifikasi === "menunggu"   ? "border-yellow-200" :
              item.status_verifikasi === "bermasalah" ? "border-red-200" : ""
            }`}>

            <div className="flex justify-between items-start mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Car size={14} className="text-teal-600 flex-shrink-0" />
                  <p className="font-semibold text-gray-800 text-sm">
                    {item.Pengajuan?.Mobil?.tipe_mobil || "-"} — {item.Pengajuan?.Mobil?.plat_nomor || "-"}
                  </p>
                </div>
                {/* ✅ Nama + Bidang */}
                <p className="text-xs text-gray-500">
                  Dari: <span className="font-medium text-gray-700">{item.User?.nama || "-"}</span>
                  {item.User?.bidang && (
                    <span className="ml-1.5 text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded-full text-[10px]">{item.User.bidang}</span>
                  )}
                  {" · "}{formatWaktu(item.waktu_laporan)}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Gauge size={12} className="text-purple-500" />
                  <p className="text-xs text-gray-600">
                    Angka KM: <span className="font-semibold">{item.angka_km?.toLocaleString("id-ID")} km</span>
                  </p>
                </div>
              </div>
              <VerifikasiBadge status={item.status_verifikasi} />
            </div>

            <div className="bg-gray-50 rounded-xl px-3 py-2.5 mb-3">
              <p className="text-[10px] text-gray-400 font-medium mb-1">Kondisi kendaraan:</p>
              <p className="text-xs text-gray-700">{item.kondisi}</p>
            </div>

            <div className="flex items-start gap-4 mb-3 flex-wrap">
              <FotoThumb filename={item.foto_km}  label="Speedometer KM" />
              <FotoThumb filename={item.foto_bbm} label="Indikator BBM" />
              {item.nota_bbm && <FotoThumb filename={item.nota_bbm} label="Nota BBM" />}
            </div>

            {item.catatan_admin && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 mb-3 text-xs text-blue-700">
                <span className="font-semibold">Catatan Admin:</span> {item.catatan_admin}
              </div>
            )}

            {item.status_verifikasi === "menunggu" && (
              <div className="flex gap-2 pt-3 border-t">
                <button onClick={() => handleVerifikasi(item.id, "diverifikasi")}
                  className="flex items-center gap-2 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition hover:opacity-90"
                  style={{ background: "linear-gradient(to right,#059669,#10b981)" }}>
                  <CheckCircle size={13} />Verifikasi
                </button>
                <button onClick={() => handleVerifikasi(item.id, "bermasalah")}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition">
                  <AlertTriangle size={13} />Bermasalah
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {!loading && sortedData.length > perPage && (
        <div className="flex items-center justify-between px-1 text-xs text-gray-500">
          <span>{firstIndex + 1}–{Math.min(firstIndex + perPage, sortedData.length)} dari {sortedData.length}</span>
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