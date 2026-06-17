// src/components/layout/UserLayout.jsx
import socket from "../../api/socket";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { createElement, useEffect, useState } from "react";
import api from "../../api/axios";
import {
  Car, FileText, Bell, History,
  LogOut, ClipboardList, Menu, X,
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

// ✅ Header: listener hanya sekali
function Header({ onMenuClick }) {
  const navigate = useNavigate();
  const nama     = getFromStorage("nama") || "User";
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await api.get("/notifikasi/unread-count");
        setUnread(res.data.data.count);
      } catch {}
    };

    fetchUnread();

    // ✅ Satu listener, cleanup saat unmount
    const handler = () => fetchUnread();
    socket.on("notifikasi_baru", handler);
    return () => socket.off("notifikasi_baru", handler);
  }, []); // array kosong: sekali mount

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
            <p className="text-[10px] text-gray-400">Panel User</p>
          </div>
        </div>
      </div>
      <div className="relative cursor-pointer p-2 rounded-xl hover:bg-gray-100 transition"
        onClick={() => navigate("/user/notifikasi")}>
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

function SidebarContent({ onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [stats, setStats] = useState({
    mobil:     { tersedia: 0, terpakai: 0 },
    pengajuan: { menunggu: 0, diterima: 0, selesai: 0, ditolak: 0 },
    notif:     0,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [mobilRes, pengajuanRes, notifRes] = await Promise.all([
          api.get("/mobil"),
          api.get("/pengajuan/user/me"),
          api.get("/notifikasi/unread-count"),
        ]);
        const mobils     = mobilRes.data.data    || [];
        const pengajuans = pengajuanRes.data.data || [];
        setStats({
          mobil: {
            tersedia: mobils.filter((m) => m.status === "tersedia").length,
            terpakai: mobils.filter((m) => m.status === "terpakai").length,
          },
          pengajuan: {
            menunggu: pengajuans.filter((p) => p.status_pengajuan === "diajukan").length,
            diterima: pengajuans.filter((p) => p.status_pengajuan === "diterima").length,
            selesai:  pengajuans.filter((p) => p.status_pengajuan === "selesai").length,
            ditolak:  pengajuans.filter((p) => p.status_pengajuan === "ditolak").length,
          },
          notif: notifRes.data.data.count,
        });
      } catch {}
    };
    load();
  }, []);

  const logout = () => {
    socket.disconnect();
    localStorage.clear();
    sessionStorage.clear();
    navigate("/login");
  };

  const at      = (path) => location.pathname === path || location.pathname.startsWith(path + "/");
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
            <p className="text-[10px] text-white/60">Panel User</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden p-1 text-white/60 hover:text-white">
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-0.5">

        <GroupLabel>Kendaraan</GroupLabel>
        <NavItem to="/user/mobil" icon={Car} label="Kendaraan Tersedia" active={at("/user/mobil")} onClick={handleNav} />
        <StatBox rows={[
          { label: "Tersedia", value: stats.mobil.tersedia, color: "text-emerald-300" },
          { label: "Terpakai",  value: stats.mobil.terpakai, color: "text-red-300" },
        ]} />

        <GroupLabel>Peminjaman Saya</GroupLabel>
        <NavItem to="/user/pengajuan" icon={FileText} label="Pengajuan Saya" active={at("/user/pengajuan")} badge={stats.pengajuan.menunggu} onClick={handleNav} />
        <StatBox rows={[
          { label: "Menunggu", value: stats.pengajuan.menunggu, color: "text-yellow-300" },
          { label: "Diterima", value: stats.pengajuan.diterima, color: "text-blue-300" },
          { label: "Selesai",  value: stats.pengajuan.selesai,  color: "text-emerald-300" },
          { label: "Ditolak",  value: stats.pengajuan.ditolak,  color: "text-red-300" },
        ]} />

        <GroupLabel>Laporan</GroupLabel>
        <NavItem to="/user/pengembalian" icon={ClipboardList} label="Form Pengembalian" active={at("/user/pengembalian")} onClick={handleNav} />
        <NavItem to="/user/riwayat"      icon={History}       label="Riwayat Peminjaman" active={at("/user/riwayat")}      onClick={handleNav} />

        <GroupLabel>Sistem</GroupLabel>
        <NavItem to="/user/notifikasi" icon={Bell} label="Notifikasi" active={at("/user/notifikasi")} badge={stats.notif} onClick={handleNav} />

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

export default function UserLayout() {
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
        <SidebarContent />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setDrawerOpen(false)} />
      )}
      <aside className={`fixed top-0 left-0 h-screen w-72 z-50 lg:hidden flex flex-col shadow-2xl transition-transform duration-300 ${drawerOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ background: "linear-gradient(180deg,#0f766e 0%,#0a5f8a 60%,#0369a1 100%)" }}>
        <SidebarContent onClose={() => setDrawerOpen(false)} />
      </aside>

      <div className="lg:ml-64 min-h-screen flex flex-col">
        <Header onMenuClick={() => setDrawerOpen(true)} />
        <main className="flex-1 overflow-y-auto p-3 lg:p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}