// App.jsx 
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

// AUTH
import Login    from "./pages/auth/Login";


// LAYOUTS
import AdminLayout from "./components/layout/AdminLayout";
import UserLayout  from "./components/layout/UserLayout";

// ADMIN INTERNAL
import DashboardAdmin          from "./pages/admin/DashboardAdmin";
import MonitoringMobil         from "./pages/admin/MonitoringMobil";
import DataPengajuan           from "./pages/admin/DataPengajuan";
import RiwayatAdmin            from "./pages/admin/RiwayatAdmin";
import PetaMobil               from "./pages/admin/PetaMobil";
import NotifikasiAdmin         from "./pages/admin/NotifikasiAdmin";
import LaporanAdmin            from "./pages/admin/LaporanAdmin";
import ManajemenUser           from "./pages/admin/ManajemenUser";

// SECURITY
import MonitoringMobilSecurity from "./pages/admin/MonitoringMobilSecurity";

// USER
import MobilTersedia    from "./pages/user/MobilTersedia";
import FormPengajuan    from "./pages/user/FormPengajuan";
import PengajuanSaya    from "./pages/user/PengajuanSaya";
import RiwayatUser      from "./pages/user/RiwayatUser";
import NotifikasiUser   from "./pages/user/NotifikasiUser";
import FormPengembalian from "./pages/user/FormPengembalian";

// PROTEKSI
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Router>
      <Routes>

        {/* AUTH */}
        <Route path="/"         element={<Navigate to="/login" />} />
        <Route path="/login"    element={<Login />} />
        

        {/* ADMIN INTERNAL */}
        <Route path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout panelTitle="Admin Internal" />
            </ProtectedRoute>
          }>
          <Route index             element={<Navigate to="dashboard" />} />
          <Route path="dashboard"  element={<DashboardAdmin />} />
          <Route path="mobil"      element={<MonitoringMobil />} />
          <Route path="pengajuan"  element={<DataPengajuan />} />
          <Route path="riwayat"    element={<RiwayatAdmin />} />
          <Route path="laporan"    element={<LaporanAdmin />} />
          <Route path="peta"       element={<PetaMobil />} />
          <Route path="notifikasi" element={<NotifikasiAdmin />} />
          <Route path="users"      element={<ManajemenUser />} />
        </Route>

        {/* ADMIN SECURITY */}
        <Route path="/security"
          element={
            <ProtectedRoute role={["security"]}>
              <AdminLayout panelTitle="Security Admin" />
            </ProtectedRoute>
          }>
          <Route index              element={<Navigate to="pengajuan" />} />
          <Route path="pengajuan"   element={<DataPengajuan />} />
          
          <Route path="mobil"       element={<MonitoringMobilSecurity />} />
          <Route path="notifikasi"  element={<NotifikasiAdmin />} />
        </Route>

        {/* USER */}
        <Route path="/user"
          element={
            <ProtectedRoute role="user">
              <UserLayout />
            </ProtectedRoute>
          }>
          <Route index                     element={<Navigate to="mobil" />} />
          <Route path="mobil"              element={<MobilTersedia />} />
          <Route path="pengajuan/:mobilId" element={<FormPengajuan />} />
          <Route path="pengajuan"          element={<PengajuanSaya />} />
          <Route path="riwayat"            element={<RiwayatUser />} />
          <Route path="pengembalian"       element={<FormPengembalian />} />
          <Route path="notifikasi"         element={<NotifikasiUser />} />
        </Route>

        {/* 404 */}
        <Route path="*"
          element={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <p className="text-7xl font-bold text-gray-200 mb-4">404</p>
                <p className="text-lg font-semibold text-gray-600 mb-2">Page Not Found</p>
                <p className="text-sm text-gray-400 mb-6">Halaman yang kamu cari tidak ada.</p>
                <a href="/login"
                  className="inline-block px-6 py-2.5 text-white text-sm font-semibold rounded-xl transition hover:opacity-90"
                  style={{ background: "linear-gradient(to right,#0f766e,#0284c7)" }}>
                  Back to Login
                </a>
              </div>
            </div>
          }
        />

      </Routes>
    </Router>
  );
}

export default App;