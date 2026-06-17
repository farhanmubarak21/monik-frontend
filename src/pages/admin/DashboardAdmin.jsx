// pages/admin/DashboardAdmin.jsx
import { useEffect, useState } from "react";
import api from "../../api/axios";
import GrafikDashboard from "../../components/admin/GrafikDashboard";
import {
  LayoutDashboard, Car, Bell,
  BarChart3, CheckCheck, ClipboardList,
  TrendingUp, AlertCircle,
} from "lucide-react";

function StatCard({ icon: Icon, label, value, sub, loading, colorClass, bgClass, borderClass }) {
  return (
    <div className={`bg-white rounded-2xl border p-3 lg:p-4 shadow-sm ${borderClass}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-500 mb-1 truncate">{label}</p>
          <p className={`text-xl lg:text-2xl font-bold ${colorClass}`}>
            {loading
              ? <span className="inline-block w-8 h-6 bg-gray-100 rounded animate-pulse" />
              : value ?? 0}
          </p>
          {sub && <p className="text-[10px] text-gray-400 mt-0.5 truncate">{sub}</p>}
        </div>
        <div className={`p-2 lg:p-2.5 rounded-xl flex-shrink-0 ml-2 ${bgClass}`}>
          <Icon size={16} className={colorClass} />
        </div>
      </div>
    </div>
  );
}

export default function DashboardAdmin() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  const hariIni = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  useEffect(() => {
    api.get("/admin/stats")
      .then((res) => setStats(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">

      {/* HEADER */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 lg:p-2.5 rounded-xl flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <LayoutDashboard size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Dashboard</h1>
            <p className="text-[10px] lg:text-xs text-gray-400">{hariIni}</p>
          </div>
        </div>

        {!loading && stats?.pengajuanMenunggu > 0 && (
          <div className="flex items-center gap-1.5 bg-yellow-50 border border-yellow-200 rounded-xl px-2.5 py-1.5 flex-shrink-0">
            <AlertCircle size={13} className="text-yellow-600 flex-shrink-0" />
            <p className="text-[10px] lg:text-xs text-yellow-700 font-medium whitespace-nowrap">
              {stats.pengajuanMenunggu} menunggu
            </p>
          </div>
        )}
      </div>

      {/* KENDARAAN */}
      <div>
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2 px-1">
          Kendaraan
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-3">
          <StatCard icon={Car}        label="Total Kendaraan"  value={stats?.totalMobil}    sub="Semua armada"         loading={loading} colorClass="text-teal-700"    bgClass="bg-teal-50"    borderClass="border-teal-100" />
          <StatCard icon={CheckCheck} label="Tersedia"         value={stats?.mobilTersedia} sub="Siap digunakan"       loading={loading} colorClass="text-emerald-600" bgClass="bg-emerald-50" borderClass="border-emerald-100" />
          <StatCard icon={Car}        label="Sedang Dipinjam"  value={stats?.mobilTerpakai} sub="Sedang digunakan"     loading={loading} colorClass="text-red-500"     bgClass="bg-red-50"     borderClass="border-red-100" />
        </div>
      </div>

      {/* PEMINJAMAN */}
      <div>
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-2 px-1">
          Peminjaman
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-3">
          <StatCard icon={ClipboardList} label="Menunggu Persetujuan" value={stats?.pengajuanMenunggu} sub="Perlu ditinjau"      loading={loading} colorClass="text-yellow-600"  bgClass="bg-yellow-50"  borderClass="border-yellow-100" />
          <StatCard icon={TrendingUp}    label="Kembali Bulan Ini"    value={stats?.selesaiBulanIni}  sub="Berhasil dikembalikan" loading={loading} colorClass="text-emerald-600" bgClass="bg-emerald-50" borderClass="border-emerald-100" />
          <StatCard icon={Bell}          label="Notifikasi Baru"      value={stats?.notifBaru}        sub="24 jam terakhir"       loading={loading} colorClass="text-orange-500"  bgClass="bg-orange-50"  borderClass="border-orange-100" />
        </div>
      </div>

      {/* GRAFIK */}
      <div>
        <GrafikDashboard />
      </div>
    </div>
  );
}
