// pages/user/FormPengembalian.jsx
import { createElement, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import Swal from "sweetalert2";
import {
  Car, Camera, Fuel, Receipt,
  AlertTriangle, CheckCircle, Upload,
  X, Gauge, ClipboardList,
} from "lucide-react";

/* ── Preview foto ─────────────────────────── */
function FotoPreview({ file, onRemove, label }) {
  if (!file) return null;
  const url   = URL.createObjectURL(file);
  const isPdf = file.type === "application/pdf";
  return (
    <div className="relative">
      {isPdf ? (
        <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-3 py-2 text-xs text-gray-700">
          <Receipt size={14} className="text-red-500 flex-shrink-0" />
          <span className="truncate">{file.name}</span>
        </div>
      ) : (
        <div className="relative">
          <img src={url} alt={label} className="w-full h-36 object-cover rounded-xl border shadow-sm" />
          <div className="absolute bottom-0 left-0 right-0 bg-black/40 rounded-b-xl px-2 py-1">
            <p className="text-white text-[10px] font-medium text-center">{label}</p>
          </div>
        </div>
      )}
      <button type="button" onClick={onRemove}
        className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-lg">
        <X size={12} />
      </button>
    </div>
  );
}

/* ── Upload button ───────────────────────── */
function UploadBtn({ label, sublabel, icon, accept, onChange }) {
  return (
    <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl py-6 cursor-pointer hover:border-teal-400 hover:bg-teal-50/20 transition active:bg-teal-50/40 h-36">
      <div className="p-2 bg-gray-50 rounded-full mb-1.5">
        {createElement(icon, { size: 22, className: "text-gray-400" })}
      </div>
      <p className="text-xs font-semibold text-gray-600">{label}</p>
      <p className="text-[10px] text-gray-400 mt-0.5">{sublabel}</p>
      <input type="file" accept={accept} capture="environment" className="hidden" onChange={onChange} />
    </label>
  );
}

/* ── MAIN ─────────────────────────────────── */
export default function FormPengembalian() {
  const navigate = useNavigate();

  const [pengajuanAktif, setPengajuanAktif] = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [submitting,     setSubmitting]     = useState(false);
  const [sudahKirim,     setSudahKirim]     = useState(false);

  const [fotoKm,  setFotoKm]  = useState(null);
  const [fotoBbm, setFotoBbm] = useState(null);
  const [notaBbm, setNotaBbm] = useState(null);
  const [angkaKm, setAngkaKm] = useState("");

  useEffect(() => {
    const fetchAktif = async () => {
      try {
        const res   = await api.get("/pengajuan/user/me");
        const aktif = res.data.data.find((p) => p.status_pengajuan === "diterima");
        setPengajuanAktif(aktif || null);
        if (aktif) {
          const resLaporan = await api.get("/laporan/my");
          const sudah = resLaporan.data.data.find((l) => l.pengajuan_id === aktif.id);
          if (sudah) setSudahKirim(true);
        }
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    fetchAktif();
  }, []);

  const handleFileChange = (setter) => (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      Swal.fire("Ukuran File Terlalu Besar", "Maksimal ukuran file adalah 5MB", "warning");
      return;
    }
    setter(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fotoKm) {
      Swal.fire("Foto Wajib", "Foto speedometer wajib diunggah", "warning");
      return;
    }
    if (!fotoBbm) {
      Swal.fire("Foto Wajib", "Foto indikator BBM wajib diunggah", "warning");
      return;
    }
    if (!angkaKm || isNaN(angkaKm) || parseInt(angkaKm) <= 0) {
      Swal.fire("Data Wajib", "Masukkan angka KM yang valid", "warning");
      return;
    }

    const konfirmasi = await Swal.fire({
      title: "Kirim Laporan Pengembalian?",
      text:  "Pastikan semua data sudah benar sebelum dikirim.",
      icon:  "question",
      showCancelButton:   true,
      confirmButtonText:  "Kirim",
      cancelButtonText:   "Periksa Lagi",
      confirmButtonColor: "#0f766e",
    });
    if (!konfirmasi.isConfirmed) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("foto_km",  fotoKm);
      formData.append("foto_bbm", fotoBbm);
      formData.append("angka_km", angkaKm);
      if (notaBbm) formData.append("nota_bbm", notaBbm);

      await api.post("/laporan", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await Swal.fire({
        icon:  "success",
        title: "Laporan Berhasil Dikirim!",
        text:  "Segera serahkan kunci kendaraan ke admin / security.",
        confirmButtonColor: "#0f766e",
      });
      navigate("/user/riwayat");
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Terjadi kesalahan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="max-w-lg mx-auto p-4 space-y-4 animate-pulse">
        <div className="h-8 bg-gray-100 rounded w-1/2" />
        <div className="h-40 bg-gray-100 rounded-2xl" />
        <div className="h-40 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  // Tidak ada peminjaman aktif
  if (!pengajuanAktif) {
    return (
      <div className="max-w-lg mx-auto p-4">
        <div className="bg-white rounded-2xl border shadow-sm p-10 text-center">
          <Car size={48} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-600 font-semibold">Tidak Ada Peminjaman Aktif</p>
          <p className="text-gray-400 text-sm mt-2">
            Halaman ini hanya bisa diakses saat kamu sedang meminjam kendaraan.
          </p>
          <button
            onClick={() => navigate("/user/mobil")}
            className="mt-5 px-6 py-3 text-white rounded-xl text-sm font-semibold transition hover:opacity-90 w-full"
            style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
            Lihat Kendaraan Tersedia
          </button>
        </div>
      </div>
    );
  }

  // Laporan sudah dikirim
  if (sudahKirim) {
    return (
      <div className="max-w-lg mx-auto p-4">
        <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-10 text-center">
          <CheckCircle size={48} className="text-emerald-400 mx-auto mb-3" />
          <p className="text-gray-700 font-semibold">Laporan Sudah Dikirim</p>
          <p className="text-gray-400 text-sm mt-2">
            Tunggu verifikasi dari admin. Serahkan kunci jika belum.
          </p>
          <button
            onClick={() => navigate("/user/riwayat")}
            className="mt-5 px-6 py-3 text-white rounded-xl text-sm font-semibold transition hover:opacity-90 w-full"
            style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
            Lihat Riwayat
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-4 pb-8">

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl flex-shrink-0" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
          <ClipboardList size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-800">Form Pengembalian</h1>
          <p className="text-xs text-gray-500">Isi sebelum serahkan kunci ke admin / security</p>
        </div>
      </div>

      {/* INFO KENDARAAN */}
      <div className="rounded-2xl border p-4 flex items-center gap-3"
        style={{ background: "linear-gradient(135deg,#f0fdfa,#e0f2fe)", borderColor: "#0f766e40" }}>
        <div className="p-2 rounded-xl bg-white flex-shrink-0">
          <Car size={20} style={{ color: "#0f766e" }} />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-gray-800">{pengajuanAktif.Mobil?.tipe_mobil || "-"}</p>
          <p className="text-xs text-gray-500 truncate">
            {pengajuanAktif.Mobil?.plat_nomor || "-"} · Keperluan: {pengajuanAktif.alasan}
          </p>
        </div>
      </div>

      {/* PERINGATAN */}
      <div className="flex items-start gap-3 bg-yellow-50 border border-yellow-200 rounded-2xl px-4 py-3">
        <AlertTriangle size={16} className="text-yellow-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-yellow-700 leading-relaxed">
          <strong>Wajib diisi</strong> — Isi form ini sebelum menyerahkan kunci ke admin / security.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* FOTO SPEEDOMETER & BBM */}
        <div className="bg-white rounded-2xl border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-1">
            <p className="font-semibold text-gray-800 text-sm">Foto Kendaraan</p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-600">Wajib</span>
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Foto speedometer (KM) dan indikator BBM saat kendaraan dikembalikan.
          </p>

          {/* Grid 2 kolom */}
          <div className="grid grid-cols-2 gap-3">
            {fotoKm ? (
              <FotoPreview file={fotoKm} onRemove={() => setFotoKm(null)} label="Speedometer KM" />
            ) : (
              <UploadBtn
                label="Speedometer KM"
                sublabel="Foto / ambil gambar"
                icon={Camera}
                accept="image/jpeg,image/png,image/jpg"
                onChange={handleFileChange(setFotoKm)}
              />
            )}

            {fotoBbm ? (
              <FotoPreview file={fotoBbm} onRemove={() => setFotoBbm(null)} label="Indikator BBM" />
            ) : (
              <UploadBtn
                label="Indikator BBM"
                sublabel="Foto / ambil gambar"
                icon={Fuel}
                accept="image/jpeg,image/png,image/jpg"
                onChange={handleFileChange(setFotoBbm)}
              />
            )}
          </div>

          {/* Status upload */}
          <div className="flex gap-2 mt-3">
            <div className={`flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium ${fotoKm ? "bg-emerald-50 text-emerald-700" : "bg-gray-50 text-gray-400"}`}>
              {fotoKm ? <CheckCircle size={12} /> : <Camera size={12} />}
              Speedometer {fotoKm ? "✓" : "— belum"}
            </div>
            <div className={`flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium ${fotoBbm ? "bg-emerald-50 text-emerald-700" : "bg-gray-50 text-gray-400"}`}>
              {fotoBbm ? <CheckCircle size={12} /> : <Fuel size={12} />}
              BBM {fotoBbm ? "✓" : "— belum"}
            </div>
          </div>
        </div>

        {/* ANGKA KM */}
        <div className="bg-white rounded-2xl border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-1">
            <p className="font-semibold text-gray-800 text-sm">Angka Kilometer</p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-600">Wajib</span>
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Angka KM yang tertera di speedometer saat kendaraan dikembalikan.
          </p>
          <div className="relative">
            <Gauge size={16} className="absolute left-4 top-4 text-gray-400" />
            <input
              type="number"
              placeholder="Contoh: 48250"
              value={angkaKm}
              onChange={(e) => setAngkaKm(e.target.value)}
              min={1}
              className="w-full border rounded-xl pl-10 pr-4 py-3.5 text-sm outline-none focus:ring-2 focus:ring-teal-400"
              required
            />
          </div>
        </div>

        {/* NOTA BBM — opsional */}
        <div className="bg-white rounded-2xl border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-1">
            <p className="font-semibold text-gray-800 text-sm">Nota BBM</p>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-500">Opsional</span>
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Jika mengisi BBM dengan uang pribadi, lampirkan nota untuk klaim penggantian.
          </p>
          {notaBbm ? (
            <FotoPreview file={notaBbm} onRemove={() => setNotaBbm(null)} label="Nota BBM" />
          ) : (
            <UploadBtn
              label="Unggah Nota"
              sublabel="JPG / PNG / PDF"
              icon={Receipt}
              accept="image/jpeg,image/png,image/jpg,application/pdf"
              onChange={handleFileChange(setNotaBbm)}
            />
          )}
        </div>

        {/* TOMBOL KIRIM */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 text-white rounded-2xl font-bold text-base transition flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
          style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
          {submitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Mengirim...
            </>
          ) : (
            <>
              <Upload size={18} />
              Kirim Laporan Pengembalian
            </>
          )}
        </button>

        <p className="text-center text-xs text-gray-400 pb-2">
          Setelah laporan dikirim, segera serahkan kunci ke admin / security
        </p>

      </form>
    </div>
  );
}