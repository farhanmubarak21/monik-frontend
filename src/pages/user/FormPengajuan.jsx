// pages/user/FormPengajuan.jsx
import Swal from "sweetalert2";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { ClipboardList, Car, FileText } from "lucide-react";

export default function FormPengajuan() {
  const { mobilId } = useParams();
  const navigate    = useNavigate();

  const [mobil,   setMobil]   = useState(null);
  const [alasan,  setAlasan]  = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!mobilId) return;
    api.get(`/mobil/${mobilId}`)
      .then((res) => setMobil(res.data.data))
      .catch((err) => console.error("Gagal memuat mobil:", err));
  }, [mobilId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!alasan.trim() || alasan.trim().length < 3) {
      Swal.fire("Perhatian", "Keperluan minimal 3 karakter", "warning");
      return;
    }
    setLoading(true);
    try {
      await api.post("/pengajuan", { mobil_id: parseInt(mobilId), alasan });
      await Swal.fire({
        icon: "success",
        title: "Pengajuan Terkirim!",
        text: "Tunggu konfirmasi dari admin. Kamu akan mendapat notifikasi.",
        timer: 2000,
        showConfirmButton: false,
      });
      navigate("/user/mobil");
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Gagal",
        text: err.response?.data?.message || "Pengajuan gagal dikirim",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!mobil) {
    return (
      <div className="max-w-xl mx-auto p-6 space-y-4 animate-pulse">
        <div className="h-8 bg-gray-100 rounded w-1/2" />
        <div className="h-24 bg-gray-100 rounded-2xl" />
        <div className="h-40 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-4">

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
          <ClipboardList size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-800">Ajukan Peminjaman</h1>
          <p className="text-xs text-gray-500">Isi keperluan penggunaan kendaraan</p>
        </div>
      </div>

      {/* INFO MOBIL */}
      <div className="bg-white rounded-2xl border p-4 flex items-center gap-3 shadow-sm">
        <div className="p-2.5 rounded-xl flex-shrink-0"
          style={{ background: "linear-gradient(135deg,#0f766e20,#0284c720)" }}>
          <Car size={20} style={{ color: "#0f766e" }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-800">{mobil.tipe_mobil}</p>
          <p className="text-xs text-gray-500">Plat: {mobil.plat_nomor}</p>
        </div>
        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full flex-shrink-0">
          Tersedia
        </span>
      </div>

      {/* FORM */}
      <div className="bg-white rounded-2xl border shadow-sm p-5">
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* KEPERLUAN */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <FileText size={14} className="text-gray-400" />
              <label className="text-sm font-semibold text-gray-700">
                Keperluan Penggunaan Kendaraan
              </label>
              <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">
                Wajib
              </span>
            </div>
            <p className="text-xs text-gray-400 mb-2 ml-5">
              Jelaskan tujuan dan keperluan penggunaan kendaraan dengan singkat dan jelas.
            </p>
            <textarea
              rows={4}
              
              className="w-full border rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 resize-none transition"
              style={{ "--tw-ring-color": "#0f766e" }}
              onFocus={(e) => e.target.style.borderColor = "#0f766e"}
              onBlur={(e) => e.target.style.borderColor = ""}
              value={alasan}
              onChange={(e) => setAlasan(e.target.value)}
              required
              minLength={3}
            />
            <p className="text-xs text-right mt-1" style={{ color: alasan.length >= 3 ? "#0f766e" : "#9ca3af" }}>
              {alasan.length} karakter {alasan.length >= 3 ? "✓" : "(min. 3)"}
            </p>
          </div>

          {/* TOMBOL */}
          <button
            type="submit"
            disabled={loading || alasan.trim().length < 3}
            className="w-full py-3 text-white rounded-xl font-semibold text-sm transition flex items-center justify-center gap-2 shadow disabled:opacity-50"
            style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Mengirim...
              </>
            ) : (
              "Kirim Pengajuan"
            )}
          </button>

        </form>
      </div>

      {/* CATATAN */}
      <p className="text-xs text-gray-400 text-center pb-4">
        Pengajuan akan diproses oleh admin. Kamu akan mendapat notifikasi setelah disetujui atau ditolak.
      </p>

    </div>
  );
}