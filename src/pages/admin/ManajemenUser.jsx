// pages/admin/ManajemenUser.jsx
import { useEffect, useState } from "react";
import api from "../../api/axios";
import Swal from "sweetalert2";
import {
  Users, ShieldCheck, UserPlus, Trash2,
  Search, Eye, EyeOff, X, CheckCircle,
  XCircle, User, Briefcase, IdCard,
} from "lucide-react";

const BIDANG_OPTIONS = [
  "Manajer",
  "Bagian Teknik",
  "Bagian Transaksi Energi",
  "Bagian Pemasaran & Pelayanan Pelanggan",
  "Bagian Keuangan & Umum",
  "Bagian K3L",
  "Bagian Logistik",
];

function RoleBadge({ role }) {
  const map = {
    admin:    { cls: "bg-blue-100 text-blue-700",     label: "Admin Internal", icon: <ShieldCheck size={10} /> },
    security: { cls: "bg-purple-100 text-purple-700", label: "Admin Security", icon: <ShieldCheck size={10} /> },
    user:     { cls: "bg-gray-100 text-gray-600",     label: "User",           icon: <User size={10} /> },
  };
  const r = map[role] || { cls: "bg-gray-100 text-gray-500", label: role, icon: null };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${r.cls}`}>
      {r.icon}{r.label}
    </span>
  );
}

const pwRules = [
  { id: "len",     label: "Min. 8 karakter",        test: (p) => p.length >= 8 },
  { id: "upper",   label: "Huruf kapital (A-Z)",     test: (p) => /[A-Z]/.test(p) },
  { id: "number",  label: "Angka (0-9)",             test: (p) => /[0-9]/.test(p) },
  { id: "special", label: "Karakter khusus (!@#...)", test: (p) => /[^a-zA-Z0-9]/.test(p) },
];

const initialForm = { nama: "", username: "", email: "", password: "", bidang: "" };

export default function ManajemenUser() {
  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState("");
  const [filterRole, setFilterRole] = useState("semua");
  const [showModal,  setShowModal]  = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPass,   setShowPass]   = useState(false);

  const [roleBaru,   setRoleBaru]   = useState("user");
  const [form,       setForm]       = useState(initialForm);
  const [formError,  setFormError]  = useState("");

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users");
      setUsers(res.data.data);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const filtered = users.filter((u) => {
    const matchSearch =
      u.nama?.toLowerCase().includes(search.toLowerCase())     ||
      u.email?.toLowerCase().includes(search.toLowerCase())    ||
      u.username?.toLowerCase().includes(search.toLowerCase()) ||
      u.bidang?.toLowerCase().includes(search.toLowerCase());
    return matchSearch && (filterRole === "semua" || u.role === filterRole);
  });

  const totalAdmin    = users.filter((u) => u.role === "admin").length;
  const totalSecurity = users.filter((u) => u.role === "security").length;
  const totalUser     = users.filter((u) => u.role === "user").length;

  const handleDelete = async (id, nama) => {
    const c = await Swal.fire({
      title: `Hapus akun "${nama}"?`,
      text:  "Tindakan ini tidak dapat dibatalkan.",
      icon:  "warning",
      showCancelButton:   true,
      confirmButtonText:  "Hapus",
      cancelButtonText:   "Batal",
      confirmButtonColor: "#dc2626",
    });
    if (!c.isConfirmed) return;
    try {
      await api.delete(`/users/${id}`);
      Swal.fire({ icon: "success", title: "Akun dihapus", timer: 1200, showConfirmButton: false });
      fetchUsers();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus user", "error");
    }
  };

  const openModal = (role) => {
    setRoleBaru(role);
    setForm(initialForm);
    setFormError("");
    setShowPass(false);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const allValid = pwRules.every((r) => r.test(form.password));
    if (!allValid) { setFormError("Password tidak memenuhi semua persyaratan"); return; }

    if (roleBaru === "user" && !form.bidang) {
      setFormError("Bidang / Divisi wajib diisi untuk akun User");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/users", { ...form, role: roleBaru });
      Swal.fire({
        icon:  "success",
        title: roleBaru === "user" ? "Akun User Dibuat!" : "Akun Security Dibuat!",
        html:  `<div style="text-align:left;background:#f8fafc;border-radius:8px;padding:10px 14px;font-size:12px">
                  <div><b>Nama:</b> ${form.nama}</div>
                  <div><b>ID Pegawai:</b> ${form.email}</div>
                  <div><b>Password:</b> ${form.password}</div>
                  ${roleBaru === "user" ? `<div><b>Bidang:</b> ${form.bidang}</div>` : ""}
                </div>
                <p style="font-size:11px;color:#6b7280;margin-top:8px">Simpan ID Pegawai dan password, lalu berikan ke pegawai yang bersangkutan.</p>`,
        confirmButtonColor: "#0f766e",
      });
      setShowModal(false);
      setForm(initialForm);
      fetchUsers();
    } catch (err) {
      setFormError(err.response?.data?.message || "Gagal membuat akun");
    } finally {
      setSubmitting(false);
    }
  };

  const pwValid = pwRules.every((r) => r.test(form.password));
  const isUser  = roleBaru === "user";

  return (
    <>
      <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
              <Users size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg lg:text-xl font-bold text-gray-800">Manajemen User</h1>
              <p className="text-xs text-gray-500 hidden sm:block">Kelola akun User, Admin Security, dan Admin Internal</p>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={() => openModal("user")}
              className="flex items-center gap-2 text-white px-3 lg:px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold shadow transition hover:opacity-90"
              style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
              <UserPlus size={15} />
              <span className="hidden sm:inline">Tambah User</span>
              <span className="sm:hidden">User</span>
            </button>
            <button onClick={() => openModal("security")}
              className="flex items-center gap-2 text-white px-3 lg:px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold shadow transition hover:opacity-90"
              style={{ background: "linear-gradient(to right,#7c3aed,#6d28d9)" }}>
              <ShieldCheck size={15} />
              <span className="hidden sm:inline">Tambah Security</span>
              <span className="sm:hidden">Security</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Admin Internal", value: totalAdmin,    color: "text-blue-700",   border: "border-blue-100" },
            { label: "Admin Security", value: totalSecurity, color: "text-purple-700", border: "border-purple-100" },
            { label: "User",           value: totalUser,     color: "text-gray-700",   border: "border-gray-200" },
          ].map((s) => (
            <div key={s.label} className={`bg-white rounded-xl border p-3 shadow-sm ${s.border}`}>
              <p className="text-[10px] text-gray-400 truncate">{s.label}</p>
              <p className={`text-xl font-bold ${s.color}`}>{loading ? "..." : s.value}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
            <input type="text" placeholder="Cari nama, ID Pegawai, bidang..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full border rounded-xl pl-8 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-400" />
          </div>
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}
            className="border rounded-xl px-2 lg:px-3 py-2 text-xs lg:text-sm">
            <option value="semua">Semua Role</option>
            <option value="admin">Admin Internal</option>
            <option value="security">Admin Security</option>
            <option value="user">User</option>
          </select>
        </div>

        <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto overflow-x-auto">
            <table className="w-full text-xs" style={{ minWidth: "560px" }}>
              <thead className="bg-gray-50 sticky top-0 z-10 border-b">
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 w-10">No</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500">Nama</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">ID Pegawai</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 whitespace-nowrap">Bidang / Divisi</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500">Role</th>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-gray-500">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b animate-pulse">
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-3 py-3"><div className="h-3 bg-gray-100 rounded" /></td>
                      ))}
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-14 text-gray-400">
                    <Users size={32} className="mx-auto mb-2 text-gray-200" />
                    <p className="text-sm">Tidak ada data user</p>
                  </td></tr>
                ) : filtered.map((user, i) => (
                  <tr key={user.id} className={`border-b hover:bg-gray-50 transition ${user.role === "security" ? "bg-purple-50/20" : ""}`}>
                    <td className="px-3 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ background: user.role === "admin" ? "linear-gradient(135deg,#3b82f6,#1d4ed8)" : user.role === "security" ? "linear-gradient(135deg,#7c3aed,#6d28d9)" : "linear-gradient(135deg,#0f766e,#0284c7)" }}>
                          {user.nama?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{user.nama}</p>
                          <p className="text-gray-400 text-[10px]">{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-gray-500 whitespace-nowrap">{user.email}</td>
                    <td className="px-3 py-3">
                      {user.bidang ? (
                        <div className="flex items-center gap-1">
                          <Briefcase size={10} className="text-gray-300 flex-shrink-0" />
                          <span className="text-gray-600">{user.bidang}</span>
                        </div>
                      ) : (
                        <span className="text-gray-300 text-[10px]">
                          {user.role === "security" || user.role === "admin" ? "—" : "Belum diisi"}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3"><RoleBadge role={user.role} /></td>
                    <td className="px-3 py-3 text-center">
                      {user.role !== "admin" ? (
                        <button onClick={() => handleDelete(user.id, user.nama)}
                          className="p-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white transition">
                          <Trash2 size={12} />
                        </button>
                      ) : <span className="text-gray-300 text-[10px]">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 border-t bg-gray-50 text-xs text-gray-400">
            Menampilkan {filtered.length} dari {users.length} akun
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div className="flex items-center gap-2">
                <div className={`p-1.5 rounded-lg ${isUser ? "bg-teal-100" : "bg-purple-100"}`}>
                  {isUser ? <User size={16} className="text-teal-700" /> : <ShieldCheck size={16} className="text-purple-700" />}
                </div>
                <h2 className="font-bold text-gray-800">{isUser ? "Buat Akun User" : "Buat Akun Security"}</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 p-1"><X size={18} /></button>
            </div>

            <div className={`mx-6 mt-4 rounded-xl px-3 py-2.5 ${isUser ? "bg-teal-50 border border-teal-200" : "bg-purple-50 border border-purple-200"}`}>
              <p className={`text-xs leading-relaxed ${isUser ? "text-teal-700" : "text-purple-700"}`}>
                {isUser
                  ? "Akun ini untuk pegawai PLN — bisa mengajukan dan mengembalikan peminjaman kendaraan."
                  : "Akun ini untuk Admin Security — hanya bisa menyetujui/menolak pengajuan dan melihat data kendaraan."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-4 space-y-3">
              {formError && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs text-red-600">
                  <XCircle size={13} className="flex-shrink-0 mt-0.5" />{formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Nama Lengkap</label>
                <input
                  value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400" required />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Username</label>
                <input 
                  value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400" required />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1 flex items-center gap-1.5">
                  <IdCard size={12} className="text-gray-400" />
                  ID Pegawai
                  <span className="text-[10px] text-gray-400 font-normal">(sesuai data kantor)</span>
                </label>
                <input 
                  value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400" required />
              </div>

              {isUser && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Bidang / Divisi</label>
                  <select value={form.bidang} onChange={(e) => setForm({ ...form, bidang: e.target.value })}
                    className="w-full border rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400 bg-white" required>
                    <option value="">-- Pilih Bidang / Divisi --</option>
                    {BIDANG_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Password</label>
                <div className="relative">
                  <input type={showPass ? "text" : "password"} placeholder="Min. 8 karakter + huruf kapital + angka"
                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full border rounded-xl px-3 pr-10 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-400" required />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-gray-400" tabIndex={-1}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {form.password && (
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5">
                    {pwRules.map((r) => {
                      const ok = r.test(form.password);
                      return (
                        <div key={r.id} className={`flex items-center gap-1 text-[10px] ${ok ? "text-emerald-600" : "text-gray-400"}`}>
                          {ok ? <CheckCircle size={9} /> : <XCircle size={9} />}{r.label}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-sm font-semibold text-gray-600 hover:bg-gray-200 transition">
                  Batal
                </button>
                <button type="submit" disabled={submitting || !pwValid}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: isUser ? "linear-gradient(to right,#0f766e,#0284c7)" : "linear-gradient(to right,#7c3aed,#6d28d9)" }}>
                  {submitting ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />Membuat...</> : <><UserPlus size={14} />Buat Akun</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}