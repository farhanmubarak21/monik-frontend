// src/components/layout/AdminLayout.jsx
import socket from "../../api/socket";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { createElement, useEffect, useState } from "react";
import api from "../../api/axios";
import {
  LayoutDashboard, Car, FileText, Clock,
  MapPin, Bell, LogOut, ClipboardCheck,
  ShieldCheck, Users, Menu, X,
} from "lucide-react";

function getFromStorage(key) {
  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

function NavItem({ to, icon, label, active, badge, onClick }) {
  return (
    <Link to={to} onClick={onClick}
      className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all ${
        active ? "bg-white/20 text-white shadow-sm" : "text-white/70 hover:bg-white/10 hover:text-white"
      }`}>
      <div className={`flex-shrink-0 ${active ? "text-white" : "text-white/60"}`}>
        {createElement(icon, { size: 18 })}
      </div>
      <span className="flex-1 truncate">{label}</span>
      {badge > 0 && (
        <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

function GroupLabel({ children }) {
  return (
    <p className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-widest text-white/40 select-none">
      {children}
    </p>
  );
}

function StatRow({ label, value, color = "text-white/70" }) {
  return (
    <div className="flex justify-between items-center px-3 py-0.5">
      <span className="text-[11px] text-white/50">{label}</span>
      <span className={`text-[11px] font-semibold ${color}`}>{value}</span>
    </div>
  );
}

function StatBox({ rows }) {
  if (!rows?.length) return null;
  return (
    <div className="mx-2 mb-1 rounded-lg bg-white/5 border border-white/10 py-1.5 space-y-0.5">
      {rows.map((r) => (
        <StatRow key={r.label} label={r.label} value={r.value} color={r.color} />
      ))}
    </div>
  );
}

// ✅ Header: listener hanya didaftarkan sekali
function Header({ panelTitle, onMenuClick }) {
  const navigate = useNavigate();
  const nama     = getFromStorage("nama") || "Admin";
  const role     = getFromStorage("role");
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await api.get("/notifikasi/admin/unread-count");
        setUnread(res.data.data.count);
      } catch {}
    };

    fetchUnread();

    // ✅ Satu listener, cleanup saat unmount
    const handler = () => fetchUnread();
    socket.on("notifikasi_baru", handler);
    return () => socket.off("notifikasi_baru", handler);
  }, []); // array kosong: sekali mount saja

  const notifPath = role === "security" ? "/security/notifikasi" : "/admin/notifikasi";

  return (
    <header className="h-14 bg-white border-b shadow-sm px-4 flex justify-between items-center sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-xl hover:bg-gray-100 transition flex-shrink-0">
          <Menu size={20} className="text-gray-600" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            {nama.charAt(0).toUpperCase()}
          </div>
          <div className="leading-tight hidden sm:block">
            <p className="text-sm font-semibold text-gray-800 truncate max-w-[120px]">{nama}</p>
            <p className="text-[10px] text-gray-400">{panelTitle}</p>
          </div>
        </div>
      </div>
      <div className="relative cursor-pointer p-2 rounded-xl hover:bg-gray-100 transition" onClick={() => navigate(notifPath)}>
        <Bell size={20} className="text-gray-600" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </div>
    </header>
  );
}

function SidebarContent({ panelTitle, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const role     = getFromStorage("role");
  const isSec    = role === "security";

  const [stats, setStats] = useState({
    mobil:     { semua: 0, tersedia: 0, terpakai: 0 },
    pengajuan: { menunggu: 0, aktif: 0 },
    laporan:   { menunggu: 0, diverifikasi: 0, bermasalah: 0 },
    notif:     0,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [mobilRes, pengajuanRes, laporanRes, notifRes] = await Promise.all([
          api.get("/mobil"),
          api.get("/pengajuan"),
          isSec ? Promise.resolve({ data: { data: [] } }) : api.get("/laporan"),
          api.get("/notifikasi/admin/unread-count"),
        ]);
        const mobils     = mobilRes.data.data    || [];
        const pengajuans = pengajuanRes.data.data || [];
        const laporans   = laporanRes.data.data   || [];
        setStats({
          mobil: {
            semua:    mobils.length,
            tersedia: mobils.filter((m) => m.status === "tersedia").length,
            terpakai: mobils.filter((m) => m.status === "terpakai").length,
          },
          pengajuan: {
            menunggu: pengajuans.filter((p) => p.status_pengajuan === "diajukan").length,
            aktif:    pengajuans.filter((p) => p.status_pengajuan === "diterima").length,
          },
          laporan: {
            menunggu:     laporans.filter((l) => l.status_verifikasi === "menunggu").length,
            diverifikasi: laporans.filter((l) => l.status_verifikasi === "diverifikasi").length,
            bermasalah:   laporans.filter((l) => l.status_verifikasi === "bermasalah").length,
          },
          notif: notifRes.data.data.count,
        });
      } catch {}
    };
    load();
  }, [isSec]);

  const logout = () => {
    socket.disconnect();
    localStorage.clear();
    sessionStorage.clear();
    navigate("/login");
  };

  const at        = (path) => location.pathname === path;
  const P         = (path) => (isSec ? `/security/${path}` : `/admin/${path}`);
  const handleNav = () => { if (onClose) onClose(); };

  return (
    <div className="flex flex-col h-full">
      {/* LOGO */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Car size={18} className="text-white" />
          </div>
          <div className="leading-tight">
            <h2 className="text-sm font-bold text-white tracking-wide">MONIK</h2>
            <p className="text-[10px] text-white/60">{panelTitle}</p>
          </div>
        </div>
        {isSec && <ShieldCheck size={16} className="text-yellow-300" />}
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-1 text-white/60 hover:text-white ml-auto">
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-0.5">

        {/* ADMIN INTERNAL ONLY */}
        {!isSec && (
          <>
            <GroupLabel>Utama</GroupLabel>
            <NavItem to="/admin/dashboard" icon={LayoutDashboard} label="Dashboard" active={at("/admin/dashboard")} onClick={handleNav} />

            <GroupLabel>Kendaraan</GroupLabel>
            <NavItem to="/admin/mobil" icon={Car} label="Monitoring Kendaraan" active={at("/admin/mobil")} onClick={handleNav} />
            <StatBox rows={[
              { label: "Total",    value: stats.mobil.semua,    },
              { label: "Tersedia", value: stats.mobil.tersedia, color: "text-emerald-300" },
              { label: "Terpakai",  value: stats.mobil.terpakai, color: "text-red-300" },
            ]} />
            <NavItem to="/admin/peta" icon={MapPin} label="Peta GPS" active={at("/admin/peta")} onClick={handleNav} />
          </>
        )}

        {/* SECURITY: lihat data kendaraan */}
        {isSec && (
          <>
            <GroupLabel>Kendaraan</GroupLabel>
            <NavItem to="/security/mobil" icon={Car} label="Data Kendaraan" active={at("/security/mobil")} onClick={handleNav} />
            <StatBox rows={[
              { label: "Tersedia", value: stats.mobil.tersedia || "—", color: "text-emerald-300" },
              { label: "Terpakai",  value: stats.mobil.terpakai || "—", color: "text-red-300" },
            ]} />
          </>
        )}

        {/* PEMINJAMAN */}
        <GroupLabel>Peminjaman</GroupLabel>
        <NavItem to={P("pengajuan")} icon={FileText} label="Data Pengajuan"
          active={at(P("pengajuan"))} badge={stats.pengajuan.menunggu} onClick={handleNav} />
        <StatBox rows={[
          { label: "Menunggu", value: stats.pengajuan.menunggu, color: "text-yellow-300" },
          { label: "Aktif",    value: stats.pengajuan.aktif,    color: "text-blue-300" },
        ]} />

        {/* LAPORAN — hanya admin internal */}
        {!isSec && (
          <>
            <GroupLabel>Laporan</GroupLabel>
            <NavItem to="/admin/laporan" icon={ClipboardCheck} label="Laporan Pengembalian"
              active={at("/admin/laporan")} badge={stats.laporan.menunggu} onClick={handleNav} />
            <StatBox rows={[
              { label: "Menunggu",     value: stats.laporan.menunggu,     color: "text-yellow-300" },
              { label: "Diverifikasi", value: stats.laporan.diverifikasi, color: "text-emerald-300" },
              { label: "Bermasalah",   value: stats.laporan.bermasalah,   color: "text-red-300" },
            ]} />
            <NavItem to="/admin/riwayat" icon={Clock} label="Riwayat Peminjaman"
              active={at("/admin/riwayat")} onClick={handleNav} />
          </>
        )}

        {/* SISTEM */}
        <GroupLabel>Sistem</GroupLabel>
        <NavItem to={P("notifikasi")} icon={Bell} label="Notifikasi"
          active={at(P("notifikasi"))} badge={stats.notif} onClick={handleNav} />
        {!isSec && (
          <NavItem to="/admin/users" icon={Users} label="Manajemen User"
            active={at("/admin/users")} onClick={handleNav} />
        )}

        {/* INFO SECURITY */}
        {isSec && (
          <div className="mx-2 mt-3 rounded-xl bg-white/10 border border-white/20 p-3">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck size={13} className="text-yellow-300" />
              <span className="text-xs font-semibold text-white">Admin Security</span>
            </div>
            <p className="text-[10px] text-white/60 leading-relaxed">
              Akses terbatas: persetujuan pengajuan dan lihat data kendaraan.
            </p>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition">
          <LogOut size={16} />Keluar
        </button>
      </div>
    </div>
  );
}

export default function AdminLayout({ panelTitle = "Admin Panel" }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const userId = getFromStorage("userId");
    const role   = getFromStorage("role");
    if (userId && role) socket.emit("join_room", { userId, role });
  }, []);

  useEffect(() => {
    const handleResize = () => { if (window.innerWidth >= 1024) setDrawerOpen(false); };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="bg-gray-50 min-h-screen">
      <aside className="hidden lg:flex flex-col w-64 h-screen fixed left-0 top-0 z-40 shadow-xl"
        style={{ background: "linear-gradient(180deg,#0f766e 0%,#0a5f8a 60%,#0369a1 100%)" }}>
        <SidebarContent panelTitle={panelTitle} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setDrawerOpen(false)} />
      )}
      <aside className={`fixed top-0 left-0 h-screen w-72 z-50 lg:hidden flex flex-col shadow-2xl transition-transform duration-300 ${drawerOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ background: "linear-gradient(180deg,#0f766e 0%,#0a5f8a 60%,#0369a1 100%)" }}>
        <SidebarContent panelTitle={panelTitle} onClose={() => setDrawerOpen(false)} />
      </aside>

      <div className="lg:ml-64 min-h-screen flex flex-col">
        <Header panelTitle={panelTitle} onMenuClick={() => setDrawerOpen(true)} />
        <main className="flex-1 overflow-y-auto p-3 lg:p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}