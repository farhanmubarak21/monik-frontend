// pages/admin/MonitoringMobil.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import Swal from "sweetalert2";
import { PlusCircle, Edit, Trash2, Car, Search, User, X } from "lucide-react";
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
      className={`px-3 py-2.5 text-left text-xs font-semibold cursor-pointer select-none whitespace-nowrap transition ${active ? "text-teal-700 bg-teal-50" : "text-gray-500 hover:bg-gray-100"} ${className}`}>
      {children}<SortIcon col={col} config={config} />
    </th>
  );
}

export default function MonitoringMobil() {
  const [mobil,        setMobil]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showModal,    setShowModal]    = useState(false);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [perPage,      setPerPage]      = useState(50);
  const [page,         setPage]         = useState(1);
  const [form,         setForm]         = useState({ plat_nomor: "", tipe_mobil: "", gps_device_id: "" });
  const [editId,       setEditId]       = useState(null);

  const fetchMobil = async () => {
    try {
      const res = await api.get("/mobil/monitoring");
      setMobil(res.data.data);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMobil(); }, []);

  const resetForm = () => { setForm({ plat_nomor: "", tipe_mobil: "", gps_device_id: "" }); setEditId(null); };
  const closeModal = () => { setShowModal(false); resetForm(); };
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleEdit = (item) => {
    setForm({ plat_nomor: item.plat_nomor, tipe_mobil: item.tipe_mobil, gps_device_id: item.gps_device_id || "" });
    setEditId(item.id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const c = await Swal.fire({
      title: "Hapus kendaraan?", text: "Data akan dihapus permanen",
      icon: "warning", showCancelButton: true,
      confirmButtonText: "Hapus", cancelButtonText: "Batal", confirmButtonColor: "#dc2626",
    });
    if (!c.isConfirmed) return;
    try {
      await api.delete(`/mobil/${id}`);
      Swal.fire({ icon: "success", title: "Kendaraan dihapus", timer: 1200, showConfirmButton: false });
      fetchMobil();
    } catch {
      Swal.fire("Gagal", "Gagal menghapus data", "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/mobil/${editId}`, form);
        Swal.fire({ icon: "success", title: "Data diperbarui", timer: 1200, showConfirmButton: false });
      } else {
        await api.post("/mobil", form);
        Swal.fire({ icon: "success", title: "Kendaraan ditambahkan", timer: 1200, showConfirmButton: false });
      }
      closeModal();
      fetchMobil();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Terjadi kesalahan", "error");
    }
  };

  const filteredData = useMemo(() => {
    return mobil.filter((item) => {
      const matchSearch =
        item.plat_nomor?.toLowerCase().includes(search.toLowerCase()) ||
        item.tipe_mobil?.toLowerCase().includes(search.toLowerCase()) ||
        item.nama_user?.toLowerCase().includes(search.toLowerCase())  ||
        item.bidang_user?.toLowerCase().includes(search.toLowerCase());
      return matchSearch && (filterStatus === "semua" || item.status === filterStatus);
    });
  }, [mobil, search, filterStatus]);

  const { sorted, sortConfig, requestSort } = useSort(filteredData, "plat_nomor", "asc");
  const totalPages = Math.ceil(sorted.length / perPage);
  const firstIndex = (page - 1) * perPage;
  const currentData = sorted.slice(firstIndex, firstIndex + perPage);

  return (
    <>
      <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

        {/* HEADER */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
              <Car size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg lg:text-xl font-bold text-gray-800">Monitoring Kendaraan</h1>
              <p className="text-xs text-gray-500 hidden sm:block">Kelola data kendaraan operasional PLN UP3 Pekanbaru</p>
            </div>
          </div>
          <button
            onClick={() => { resetForm(); setShowModal(true); }}
            className="flex items-center gap-2 text-white px-3 lg:px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold shadow transition hover:opacity-90"
            style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
            <PlusCircle size={15} />
            <span className="hidden sm:inline">Tambah Kendaraan</span>
            <span className="sm:hidden">Tambah</span>
          </button>
        </div>

        {/* SEARCH + FILTER */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Cari plat, tipe, nama pengguna, bidang..."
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
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        {/* TABEL — GPS ID dihapus dari kolom tabel */}
        <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto overflow-x-auto">
            <table className="w-full text-xs" style={{ minWidth: "600px" }}>
              <thead className="bg-gray-50 sticky top-0 z-10 border-b">
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                  <SortTh col="plat_nomor"   config={sortConfig} onSort={requestSort}>Kendaraan</SortTh>
                  <SortTh col="status"       config={sortConfig} onSort={requestSort}>Status</SortTh>
                  <SortTh col="nama_user"    config={sortConfig} onSort={requestSort}>Pengguna Aktif</SortTh>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Bidang</th>
                  <SortTh col="waktu_pinjam" config={sortConfig} onSort={requestSort}>Waktu Pinjam</SortTh>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-gray-500">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b animate-pulse">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-3 py-2"><div className="h-3 bg-gray-100 rounded" /></td>
                      ))}
                    </tr>
                  ))
                ) : currentData.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">
                    <Car size={32} className="mx-auto mb-2 text-gray-200" />
                    <p className="text-sm">Data tidak ditemukan</p>
                  </td></tr>
                ) : currentData.map((item, i) => (
                  <tr key={item.id} className={`border-b hover:bg-gray-50 transition ${item.status === "terpakai" ? "bg-red-50/30" : ""}`}>
                    <td className="px-3 py-2.5 text-gray-400">{firstIndex + i + 1}</td>

                    {/* Kendaraan */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-semibold text-gray-800">{item.plat_nomor}</div>
                      <div className="text-gray-400">{item.tipe_mobil}</div>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] whitespace-nowrap ${
                        item.status === "tersedia"    ? "bg-emerald-100 text-emerald-700" :
                        item.status === "maintenance" ? "bg-orange-100 text-orange-700"  :
                                                        "bg-red-100 text-red-700"
                      }`}>
                        {item.status === "tersedia" ? "Tersedia" : item.status === "terpakai" ? "Terpakai" : "Maintenance"}
                      </span>
                    </td>

                    {/* Pengguna aktif */}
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

                    {/* Waktu pinjam */}
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">
                      {formatWaktuShort(item.waktu_pinjam)}
                    </td>

                    {/* Aksi */}
                    <td className="px-3 py-2.5 text-center">
                      <div className="flex justify-center gap-1.5">
                        <button onClick={() => handleEdit(item)} className="p-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition" title="Edit kendaraan">
                          <Edit size={12} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white transition" title="Hapus kendaraan">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex items-center justify-between px-3 lg:px-4 py-2 border-t bg-gray-50 text-xs text-gray-500">
            <span className="hidden sm:block">
              {sorted.length > 0
                ? `${firstIndex + 1}–${Math.min(firstIndex + perPage, sorted.length)} dari ${sorted.length} kendaraan`
                : "Tidak ada data"}
            </span>
            <span className="sm:hidden text-[10px]">{sorted.length} kendaraan</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}
                className="px-2 lg:px-3 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 transition text-[11px]">← Prev</button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                const p = totalPages <= 3 ? i + 1 : Math.max(1, Math.min(page - 1, totalPages - 2)) + i;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg font-medium transition text-[11px] ${page === p ? "text-white" : "border hover:bg-gray-50 text-gray-600"}`}
                    style={page === p ? { background: "linear-gradient(to right,#0f766e,#0284c7)" } : {}}>{p}</button>
                );
              })}
              <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page === totalPages || !totalPages}
                className="px-2 lg:px-3 py-1 border rounded-lg disabled:opacity-40 hover:bg-gray-100 transition text-[11px]">Next →</button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-base font-bold text-gray-800">
                {editId ? "Edit Kendaraan" : "Tambah Kendaraan"}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Plat Nomor</label>
                <input
                  type="text" name="plat_nomor"
                  placeholder="Contoh: BM 1234 AB"
                  value={form.plat_nomor} onChange={handleChange}
                  className="w-full border rounded-xl px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-teal-400"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tipe Kendaraan</label>
                <input
                  type="text" name="tipe_mobil"
                  placeholder="Contoh: Toyota Avanza"
                  value={form.tipe_mobil} onChange={handleChange}
                  className="w-full border rounded-xl px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-teal-400"
                  required
                />
              </div>

              {/* GPS Device ID — tetap ada di modal untuk persiapan GPS */}
              <div className="border border-dashed border-gray-200 rounded-xl p-3">
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  GPS Device ID
                  <span className="ml-2 text-[10px] bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full font-normal">
                    Opsional — untuk integrasi GPS
                  </span>
                </label>
                <input
                  type="text" name="gps_device_id"
                  placeholder="Diisi saat perangkat GPS terpasang"
                  value={form.gps_device_id} onChange={handleChange}
                  className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50"
                />
                <p className="text-[10px] text-gray-400 mt-1.5 flex items-center gap-1">
                  <span>ℹ️</span>
                  ID ini digunakan sistem untuk mencocokkan perangkat GPS dengan kendaraan.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={closeModal}
                  className="flex-1 py-3 rounded-xl bg-gray-100 text-sm font-semibold hover:bg-gray-200 transition text-gray-600">
                  Batal
                </button>
                <button type="submit"
                  className="flex-1 py-3 rounded-xl text-white text-sm font-semibold transition hover:opacity-90"
                  style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
                  {editId ? "Perbarui" : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}