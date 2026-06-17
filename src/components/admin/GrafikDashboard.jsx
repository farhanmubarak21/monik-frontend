// src/components/admin/GrafikDashboard.jsx
import { createElement, useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, LabelList,
} from "recharts";
import {
  BarChart3, PieChart as PieIcon, Users,
  TrendingUp, TrendingDown, Calendar,
  Car, User, Clock3,
} from "lucide-react";

const DONUT_COLORS = ["#0891b2", "#0ea5e9", "#38bdf8", "#7dd3fc", "#bae6fd"];
const BULAN_NAMES  = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

function getBulanOptions() {
  const now  = new Date();
  const opts = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    opts.push({ label: `${BULAN_NAMES[d.getMonth()]} ${d.getFullYear()}`, month: d.getMonth(), year: d.getFullYear() });
  }
  return opts;
}

function hitungDurasiMenit(mulai, selesai) {
  if (!mulai || !selesai) return 0;
  return Math.max(0, (new Date(selesai) - new Date(mulai)) / (1000 * 60));
}

function formatDurasi(menit) {
  if (!menit || menit <= 0) return "—";
  const totalJam  = Math.floor(menit / 60);
  const sisaMenit = Math.round(menit % 60);
  const hari      = Math.floor(totalJam / 24);
  const sisaJam   = totalJam % 24;
  if (hari >= 1) return sisaJam > 0 ? `${hari} hari ${sisaJam} jam` : `${hari} hari`;
  if (totalJam >= 1) return sisaMenit > 0 ? `${totalJam} jam ${sisaMenit} mnt` : `${totalJam} jam`;
  return `${sisaMenit} menit`;
}

function badgeEfisiensi(menit) {
  if (!menit || menit <= 0) return null;
  const jam = menit / 60;
  if (jam < 8)   return { label: "Efisien ✓",       cls: "bg-emerald-100 text-emerald-700" };
  if (jam <= 24)  return { label: "Normal",           cls: "bg-yellow-100 text-yellow-700" };
  return              { label: "Perlu Ditinjau",  cls: "bg-red-100 text-red-600" };
}

const TooltipHarian = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-cyan-100 rounded-xl shadow-lg px-4 py-3 text-sm min-w-[140px]">
        <p className="text-xs text-gray-400 mb-1">Tanggal {label}</p>
        <p className="font-bold text-cyan-700 text-base">{payload[0].value} peminjaman</p>
      </div>
    );
  }
  return null;
};

const TooltipUser = ({ active, payload }) => {
  if (active && payload?.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-white border border-cyan-100 rounded-xl shadow-lg px-4 py-3 text-sm min-w-[200px]">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#0891b2,#22d3ee)" }}>
            {item.nama?.charAt(0)?.toUpperCase()}
          </div>
          <p className="font-bold text-gray-800 text-sm leading-tight">{item.nama}</p>
        </div>
        {item.bidang && (
          <p className="text-[11px] text-teal-600 mb-1">📋 {item.bidang}</p>
        )}
        <p className="font-semibold text-cyan-700">{payload[0].value}× meminjam bulan ini</p>
      </div>
    );
  }
  return null;
};

function Empty({ text }) {
  return (
    <div className="flex flex-col items-center justify-center h-40 text-gray-300 gap-2">
      <BarChart3 size={32} />
      <p className="text-sm">{text}</p>
    </div>
  );
}

function InsightBadge({ label, value, sub, color = "cyan" }) {
  const colors = {
    cyan:   "bg-cyan-50 text-cyan-700 border-cyan-100",
    green:  "bg-green-50 text-green-700 border-green-100",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-100",
    teal:   "bg-teal-50 text-teal-700 border-teal-100",
  };
  return (
    <div className={`rounded-lg border px-3 py-2 text-xs ${colors[color]}`}>
      <p className="font-semibold text-sm leading-tight">{value}</p>
      <p className="opacity-70">{label}</p>
      {sub && <p className="opacity-50 text-[10px] mt-0.5">{sub}</p>}
    </div>
  );
}

function ChartCard({ icon, title, subtitle, children }) {
  return (
    <div className="bg-white rounded-xl border shadow-sm p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="p-1.5 bg-cyan-50 rounded-lg">
          {createElement(icon, { size: 17, className: "text-cyan-700" })}
        </div>
        <div>
          <p className="font-semibold text-gray-800 text-sm leading-tight">{title}</p>
          <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function RekapBulanan({ riwayat, bulanDipilih }) {
  const data = useMemo(() => {
    const filtered = riwayat.filter((item) => {
      const tgl = item.waktu_kembali || item.waktu_pakai;
      if (!tgl) return false;
      const d = new Date(tgl);
      return d.getMonth() === bulanDipilih.month && d.getFullYear() === bulanDipilih.year;
    });
    const total         = filtered.length;
    const totalMenit    = filtered.reduce((s, item) => s + hitungDurasiMenit(item.waktu_pakai, item.waktu_kembali), 0);
    const rataRataMenit = total > 0 ? totalMenit / total : 0;
    const mobilMap = {};
    filtered.forEach((item) => { const p = item.plat_nomor || "-"; mobilMap[p] = (mobilMap[p] || 0) + 1; });
    const topMobil = Object.entries(mobilMap).sort((a, b) => b[1] - a[1])[0];
    const userMap = {};
    filtered.forEach((item) => {
      const key = item.nama_user || "—";
      if (!userMap[key]) userMap[key] = { count: 0, bidang: item.bidang_user };
      userMap[key].count++;
    });
    const topUser = Object.entries(userMap).sort((a, b) => b[1].count - a[1].count)[0];
    return { total, rataRataMenit, topMobil, topUser };
  }, [riwayat, bulanDipilih]);

  const badge = badgeEfisiensi(data.rataRataMenit);

  return (
    <div className="bg-gradient-to-r from-teal-50 to-blue-50 border border-teal-100 rounded-xl p-4 mb-1">
      <div className="flex items-center gap-2 mb-3">
        <Calendar size={14} className="text-teal-600" />
        <p className="text-sm font-semibold text-teal-800">Rekap {bulanDipilih.label}</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="bg-white rounded-xl px-3 py-2.5 border border-teal-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1">
            <BarChart3 size={12} className="text-teal-600" />
            <p className="text-[10px] text-gray-500">Total Peminjaman</p>
          </div>
          <p className="text-2xl font-bold text-teal-700">{data.total}</p>
          <p className="text-[10px] text-gray-400">kali bulan ini</p>
        </div>

        <div className="bg-white rounded-xl px-3 py-2.5 border border-blue-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock3 size={12} className="text-blue-600" />
            <p className="text-[10px] text-gray-500">Rata-rata Durasi</p>
          </div>
          <p className="text-base font-bold text-blue-700 leading-tight">
            {data.rataRataMenit > 0 ? formatDurasi(data.rataRataMenit) : "—"}
          </p>
          <p className="text-[10px] text-gray-400 mb-1">per peminjaman</p>
          {badge && (
            <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>
              {badge.label}
            </span>
          )}
        </div>

        <div className="bg-white rounded-xl px-3 py-2.5 border border-cyan-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1">
            <Car size={12} className="text-cyan-600" />
            <p className="text-[10px] text-gray-500">Kendaraan Tersibuk</p>
          </div>
          <p className="text-base font-bold text-cyan-700 leading-tight truncate">
            {data.topMobil ? data.topMobil[0] : "—"}
          </p>
          <p className="text-[10px] text-gray-400">
            {data.topMobil ? `${data.topMobil[1]}× digunakan` : "Belum ada data"}
          </p>
        </div>

        <div className="bg-white rounded-xl px-3 py-2.5 border border-teal-100 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1">
            <User size={12} className="text-teal-600" />
            <p className="text-[10px] text-gray-500">Peminjam Terbanyak</p>
          </div>
          <p className="text-sm font-bold text-teal-700 leading-tight truncate">
            {data.topUser ? data.topUser[0] : "—"}
          </p>
          <p className="text-[10px] text-gray-400 truncate">
            {data.topUser ? `${data.topUser[1].count}× · ${data.topUser[1].bidang || "—"}` : "Belum ada data"}
          </p>
        </div>
      </div>

      {data.total > 0 && data.rataRataMenit > 0 && (
        <div className="mt-3 bg-white/70 rounded-lg px-3 py-2 border border-teal-100">
          <p className="text-[10px] text-gray-500 leading-relaxed">
            {badge?.label === "Efisien ✓"      && "Penggunaan kendaraan sudah efisien."}
            {badge?.label === "Normal"          && "Durasi peminjaman masih dalam batas wajar."}
            {badge?.label === "Perlu Ditinjau"  && "Durasi peminjaman cukup lama, perlu ditinjau."}
          </p>
        </div>
      )}
    </div>
  );
}

function GrafikPerHari({ riwayat, bulanDipilih }) {
  const data = useMemo(() => {
    const jumlahHari = new Date(bulanDipilih.year, bulanDipilih.month + 1, 0).getDate();
    const hariMap    = {};
    for (let d = 1; d <= jumlahHari; d++) hariMap[String(d).padStart(2, "0")] = 0;
    riwayat.forEach((item) => {
      const tgl = item.waktu_kembali || item.waktu_pakai;
      if (!tgl) return;
      const d = new Date(tgl);
      if (d.getMonth() !== bulanDipilih.month || d.getFullYear() !== bulanDipilih.year) return;
      const key = String(d.getDate()).padStart(2, "0");
      if (hariMap[key] !== undefined) hariMap[key]++;
    });
    return Object.entries(hariMap).map(([tanggal, total]) => ({ tanggal, total }));
  }, [riwayat, bulanDipilih]);

  if (!data.some((d) => d.total > 0)) return <Empty text={`Belum ada data di ${bulanDipilih.label}`} />;

  const total      = data.reduce((s, d) => s + d.total, 0);
  const maxHari    = data.reduce((a, b) => (a.total >= b.total ? a : b), { tanggal: "-", total: 0 });
  const aktifCount = data.filter((d) => d.total > 0).length;
  const rataRata   = aktifCount > 0 ? (total / aktifCount).toFixed(1) : 0;
  const half       = Math.floor(data.length / 2);
  const trendUp    = data.slice(half).reduce((s, d) => s + d.total, 0) >= data.slice(0, half).reduce((s, d) => s + d.total, 0);

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <InsightBadge label="Total bulan ini" value={total}           color="cyan" />
        <InsightBadge label="Rata-rata/hari"  value={`${rataRata}×`}  color="yellow" />
        <InsightBadge label="Hari tersibuk"   value={`Tgl ${maxHari.tanggal}`} sub={`${maxHari.total}× peminjaman`} color="green" />
      </div>
      <div className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl w-fit ${trendUp ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"}`}>
        {trendUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
        {trendUp ? "Tren naik" : "Tren turun"} dibanding awal bulan
      </div>
      <ResponsiveContainer width="100%" height={170}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0891b2" stopOpacity={1} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.6} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f9ff" vertical={false} />
          <XAxis dataKey="tanggal" tick={{ fontSize: 9, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={4} />
          <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<TooltipHarian />} cursor={{ fill: "#f0f9ff" }} />
          <Bar dataKey="total" fill="url(#barGrad)" radius={[6, 6, 0, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

function GrafikTopMobilDonut({ riwayat, bulanDipilih }) {
  const data = useMemo(() => {
    const filtered = riwayat.filter((item) => {
      const tgl = item.waktu_kembali || item.waktu_pakai;
      if (!tgl) return false;
      const d = new Date(tgl);
      return d.getMonth() === bulanDipilih.month && d.getFullYear() === bulanDipilih.year;
    });
    const mobilMap = {};
    filtered.forEach((item) => { const p = item.plat_nomor || "-"; mobilMap[p] = (mobilMap[p] || 0) + 1; });
    return Object.entries(mobilMap).map(([plat, total]) => ({ plat, total })).sort((a, b) => b.total - a.total).slice(0, 5);
  }, [riwayat, bulanDipilih]);

  if (!data.length) return <Empty text={`Belum ada data di ${bulanDipilih.label}`} />;
  const total  = data.reduce((s, d) => s + d.total, 0);
  const top    = data[0];
  const persen = total > 0 ? Math.round((top.total / total) * 100) : 0;

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <InsightBadge label="Total peminjaman" value={total}    color="cyan" />
        <InsightBadge label="Kendaraan #1"     value={top.plat} sub={`${top.total}× (${persen}%)`} color="green" />
      </div>
      <ResponsiveContainer width="100%" height={170}>
        <PieChart>
          <Pie data={data} cx="42%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="total" nameKey="plat">
            {data.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} stroke="none" />)}
            <text x="42%" y="46%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 20, fontWeight: 700, fill: "#1e293b" }}>{total}</text>
            <text x="42%" y="57%" textAnchor="middle" dominantBaseline="middle" style={{ fontSize: 10, fill: "#94a3b8" }}>total</text>
          </Pie>
          <Tooltip formatter={(val, name) => [`${val}× dipinjam`, name]} contentStyle={{ borderRadius: 12, border: "1px solid #e0f2fe", fontSize: 12 }} />
          <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" iconSize={9}
            wrapperStyle={{ fontSize: 11, color: "#64748b" }}
            formatter={(val) => (val.length > 10 ? val.slice(0, 10) + "…" : val)} />
        </PieChart>
      </ResponsiveContainer>
    </>
  );
}

function GrafikTopUser({ riwayat, bulanDipilih }) {
  const data = useMemo(() => {
    const filtered = riwayat.filter((item) => {
      const tgl = item.waktu_kembali || item.waktu_pakai;
      if (!tgl) return false;
      const d = new Date(tgl);
      return d.getMonth() === bulanDipilih.month && d.getFullYear() === bulanDipilih.year;
    });
    const userMap = {};
    filtered.forEach((item) => {
      const key = item.nama_user || "Unknown";
      if (!userMap[key]) userMap[key] = { total: 0, bidang: item.bidang_user || "" };
      userMap[key].total++;
    });
    return Object.entries(userMap)
      .map(([nama, v]) => ({ nama, total: v.total, bidang: v.bidang }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [riwayat, bulanDipilih]);

  if (!data.length) return <Empty text={`Belum ada data di ${bulanDipilih.label}`} />;

  const top = data[0];

  // Label dipotong untuk sumbu Y, nama asli tetap di field "nama" untuk tooltip
  const dataChart = data.map((d) => ({
    ...d,
    namaLabel: d.nama.length > 13 ? d.nama.slice(0, 13) + "…" : d.nama,
  }));

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <InsightBadge label="Peminjam aktif" value={`${data.length} orang`}           color="cyan" />
        <InsightBadge label="Paling aktif"   value={top.nama.split(" ")[0]} sub={`${top.total}× · ${top.bidang || "—"}`} color="green" />
      </div>
    

      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={dataChart} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="hbarGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0891b2" />
              <stop offset="100%" stopColor="#67e8f9" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f9ff" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="namaLabel" tick={{ fontSize: 10, fill: "#475569" }} axisLine={false} tickLine={false} width={90} />
          <Tooltip content={<TooltipUser />} cursor={{ fill: "#f0f9ff" }} />
          <Bar dataKey="total" fill="url(#hbarGrad)" radius={[0, 6, 6, 0]} maxBarSize={18}>
            <LabelList dataKey="total" position="right" style={{ fontSize: 11, fontWeight: 600, fill: "#0891b2" }} formatter={(v) => `${v}×`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Daftar nama lengkap selalu terlihat */}
      <div className="border-t pt-2 space-y-1.5">
        <p className="text-[10px] font-semibold text-gray-400">Nama Lengkap:</p>
        {data.map((item, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0"
                style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}>
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-gray-800 leading-tight">{item.nama}</p>
                {item.bidang && <p className="text-[10px] text-teal-600">{item.bidang}</p>}
              </div>
            </div>
            <span className="text-[11px] font-bold text-cyan-700 flex-shrink-0">{item.total}×</span>
          </div>
        ))}
      </div>
    </>
  );
}

export default function GrafikDashboard() {
  const bulanOptions = useMemo(() => getBulanOptions(), []);
  const [bulanIdx,   setBulanIdx] = useState(0);
  const [riwayat,    setRiwayat]  = useState([]);
  const [loading,    setLoading]  = useState(true);

  const bulanDipilih = bulanOptions[bulanIdx];

  useEffect(() => {
    api.get("/riwayat")
      .then((res) => setRiwayat(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-28 bg-gray-50 rounded-xl animate-pulse border" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {[1,2,3].map((i) => (
            <div key={i} className="bg-white rounded-xl border shadow-sm p-4 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-2/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/3 mb-3" />
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="h-10 bg-gray-50 rounded-lg" /><div className="h-10 bg-gray-50 rounded-lg" />
              </div>
              <div className="h-40 bg-gray-50 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-teal-600" />
          <p className="text-sm font-semibold text-gray-700">Analitik Peminjaman</p>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-xs text-gray-400 hidden sm:block">Tampilkan bulan:</p>
          <select value={bulanIdx} onChange={(e) => setBulanIdx(parseInt(e.target.value))}
            className="border rounded-xl px-3 py-1.5 text-xs font-medium outline-none focus:ring-2 focus:ring-teal-400 bg-white"
            style={{ borderColor: "#0f766e40" }}>
            {bulanOptions.map((opt, i) => (
              <option key={i} value={i}>{opt.label}{i === 0 ? " (Bulan ini)" : ""}</option>
            ))}
          </select>
        </div>
      </div>

      <RekapBulanan riwayat={riwayat} bulanDipilih={bulanDipilih} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <ChartCard icon={BarChart3} title="Peminjaman Per Hari" subtitle={bulanDipilih.label}>
          <GrafikPerHari riwayat={riwayat} bulanDipilih={bulanDipilih} />
        </ChartCard>
        <ChartCard icon={PieIcon} title="Kendaraan Terpopuler" subtitle={`Top 5 · ${bulanDipilih.label}`}>
          <GrafikTopMobilDonut riwayat={riwayat} bulanDipilih={bulanDipilih} />
        </ChartCard>
        <ChartCard icon={Users} title="Peminjam Aktif" subtitle={`Top 5 · ${bulanDipilih.label}`}>
          <GrafikTopUser riwayat={riwayat} bulanDipilih={bulanDipilih} />
        </ChartCard>
      </div>
    </div>
  );
}