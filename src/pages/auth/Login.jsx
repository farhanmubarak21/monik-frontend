// pages/auth/Login.jsx
// ✅ REVISI: hapus link "Daftar di sini" (registrasi mandiri dihapus).
// Field email diubah jadi "ID Pegawai" (format tanpa @, contoh: haris.samel)

import { useState, useRef } from "react";
import api from "../../api/axios";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { EyeIcon, EyeOffIcon, ShieldCheck, IdCard, Lock } from "lucide-react";
import logoPLN  from "../../assets/logo-pln.png";
import logoPLN2 from "../../assets/logo-pln2.png";


export default function Login() {
  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember]         = useState(false);
  const [loading, setLoading]           = useState(false);
  const [errorMsg, setErrorMsg]         = useState("");


  const [cooldown, setCooldown]   = useState(0);
  const cooldownRef               = useRef(null);
  const [failCount, setFailCount] = useState(0);

  const navigate = useNavigate();

  const startCooldown = (seconds) => {
    setCooldown(seconds);
    let s = seconds;
    cooldownRef.current = setInterval(() => {
      s -= 1;
      setCooldown(s);
      if (s <= 0) clearInterval(cooldownRef.current);
    }, 1000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    // Validasi dasar di frontend
    if (!email.trim()) { setErrorMsg("ID Pegawai wajib diisi"); return; }
    if (!password)     { setErrorMsg("Password wajib diisi"); return; }

    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      const { token, role, id, nama } = res.data.data;

      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("token",  token);
      storage.setItem("role",   role);
      storage.setItem("userId", String(id));
      storage.setItem("nama",   nama);

      // Reset fail counter
      setFailCount(0);

      await Swal.fire({
        icon: "success",
        title: `Selamat datang, ${nama}!`,
        text: `Login sebagai ${role === "admin" ? "Admin Internal" : role === "security" ? "Admin Security" : "User"}`,
        timer: 1500,
        showConfirmButton: false,
      });

  
      if (role === "admin")    navigate("/admin/dashboard");
      else if (role === "security") navigate("/security/pengajuan");
      else navigate("/user/mobil");

    } catch (err) {
      const msg = err.response?.data?.message || "ID Pegawai atau password salah";

      const newFail = failCount + 1;
      setFailCount(newFail);
      setErrorMsg(msg);

      // Setelah 3x gagal → cooldown 10 detik
      if (newFail >= 3) {
        startCooldown(10);
        setErrorMsg(`${msg}. Terlalu banyak percobaan. Tunggu 10 detik.`);
        setFailCount(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = loading || cooldown > 0;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* HEADER PLN */}
      <div className="h-14 bg-gradient-to-r from-teal-900 to-cyan-500" />

      {/* MAIN */}
      <div className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white border shadow-xl rounded-2xl p-8">

          {/* LOGO */}
          <div className="flex justify-center mb-5">
            <img src={logoPLN} alt="PLN" className="w-36" />
          </div>

          {/* JUDUL */}
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-gray-800"> Sign In</h2>
            <p className="text-xs text-gray-400 mt-1">
            
            </p>
          </div>

          {/* ERROR MESSAGE */}
          {errorMsg && (
            <div className="mb-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs text-red-600">
              <ShieldCheck size={14} className="flex-shrink-0 mt-0.5" />
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">

            {/* ID PEGAWAI */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                ID Admin/Pegawai
              </label>
              <div className="relative">
                <IdCard size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder=""
                  className={`w-full border rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none transition ${
                    errorMsg ? "border-red-300 focus:ring-2 focus:ring-red-200" : "focus:ring-2 focus:ring-cyan-400"
                  }`}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setErrorMsg(""); }}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 8 karakter"
                  className={`w-full border rounded-xl pl-9 pr-10 py-2.5 text-sm outline-none transition ${
                    errorMsg ? "border-red-300 focus:ring-2 focus:ring-red-200" : "focus:ring-2 focus:ring-cyan-400"
                  }`}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrorMsg(""); }}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                </button>
              </div>
            </div>

            {/* REMEMBER ME */}
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-gray-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={() => setRemember(!remember)}
                  className="rounded"
                />
                Ingat saya
              </label>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={isDisabled}
              className={`w-full py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 ${
                isDisabled
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-teal-700 to-cyan-600 hover:from-teal-800 hover:to-cyan-700 text-white shadow"
              }`}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Memverifikasi...
                </>
              ) : cooldown > 0 ? (
                `Tunggu ${cooldown} detik...`
              ) : (
                "Masuk"
              )}
            </button>

          </form>

          {/* ✅ Link "Daftar di sini" DIHAPUS — akun dibuat oleh Admin Internal */}

          {/* INFO KEAMANAN */}
          <div className="mt-5 flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
            <ShieldCheck size={13} className="text-green-500 flex-shrink-0" />
            <p className="text-[10px] text-gray-400 leading-relaxed">
              Sistem ini hanya untuk pegawai PLN UP3 Pekanbaru yang berwenang.
              Akun dibuat oleh Admin Internal. Akses tidak sah akan dicatat dan dilaporkan.
            </p>
          </div>

        </div>
      </div>

      {/* FOOTER */}
      <footer className="bg-gradient-to-r from-teal-900 to-cyan-500 text-white text-xs py-3 px-8">
        <div className="flex items-center gap-2">
          <img src={logoPLN2} alt="PLN" className="w-6" />
          <div>
            PLN Identity and Access Management
            <div className="opacity-70">Copyright © 2025 PT PLN (Persero) UP3 Pekanbaru</div>
          </div>
        </div>
      </footer>
    </div>
  );
}