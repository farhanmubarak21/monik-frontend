// pages/admin/PetaMobil.jsx
import { useEffect, useRef, useState } from "react";
import socket from "../../api/socket";
import { MapPin, Car, RefreshCw, Navigation, Info } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// ── Koordinat Kantor PLN UP3 Pekanbaru ──
// Jl. Dr. Setia Budhi No.57, Rintis, Kec. Lima Puluh, Pekanbaru, Riau 28155
const PLN_LAT = 0.5335;
const PLN_LNG = 101.4478;

// ── 2 Mobil Demo (statis, posisi di sekitar kantor) ──
const DEMO_MOBIL = [
  {
    id:         1,
    plat_nomor: "BM 8440 QQ",
    tipe_mobil: "DOUBLE CABIN",
    status:     "tersedia",
    latitude:   0.5341,
    longitude:  101.4465,
    waktu:      new Date().toISOString(),
  },
  {
    id:         2,
    plat_nomor: "BM 1893 AAB",
    tipe_mobil: "TERIOS",
    status:     "tersedia",
    latitude:   0.5328,
    longitude:  101.4490,
    waktu:      new Date().toISOString(),
  },
];

export default function PetaMobil() {
  const mapRef      = useRef(null);
  const mapInstance = useRef(null);
  const markersRef  = useRef({});
  const [selected,  setSelected]  = useState(null);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // Init peta — hanya sekali
  useEffect(() => {
    if (mapInstance.current) return;

    mapInstance.current = L.map(mapRef.current, {
      center:             [PLN_LAT, PLN_LNG],
      zoom:               16,
      zoomControl:        true,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom:     19,
      attribution: "© OpenStreetMap",
    }).addTo(mapInstance.current);

    // ── Marker Kantor PLN ──
    const plnIcon = L.divIcon({
      html: `<div style="background:linear-gradient(135deg,#0f766e,#0284c7);width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35)">
               <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
             </div>`,
      className:  "",
      iconSize:   [36, 36],
      iconAnchor: [18, 18],
    });

    L.marker([PLN_LAT, PLN_LNG], { icon: plnIcon })
      .addTo(mapInstance.current)
      .bindPopup(`
        <div style="font-family:sans-serif;min-width:200px;padding:4px 0">
          <p style="font-weight:700;font-size:13px;margin:0 0 4px">PLN UP3 Pekanbaru</p>
          <p style="font-size:11px;color:#6b7280;margin:0">Jl. Dr. Setia Budhi No.57</p>
          <p style="font-size:11px;color:#6b7280;margin:0">Rintis, Kec. Lima Puluh</p>
          <p style="font-size:11px;color:#6b7280;margin:0">Pekanbaru, Riau 28155</p>
        </div>
      `)
      .openPopup();

    // ── Lingkaran radius area kantor ──
    L.circle([PLN_LAT, PLN_LNG], {
      radius:      300,
      color:       "#0f766e",
      fillColor:   "#0f766e",
      fillOpacity: 0.06,
      weight:      1.5,
      dashArray:   "6 4",
    }).addTo(mapInstance.current);

    // ── Marker 2 Mobil Demo ──
    DEMO_MOBIL.forEach((item) => {
      _addMarker(item);
    });

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // ── Buat / update marker mobil ──
  const _addMarker = (item) => {
    if (!mapInstance.current) return;
    const latlng   = [item.latitude, item.longitude];
    const isActive = item.status === "terpakai";

    const carIcon = L.divIcon({
      html: `<div style="background:${isActive ? "linear-gradient(135deg,#dc2626,#ef4444)" : "linear-gradient(135deg,#059669,#10b981)"};width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3);cursor:pointer">
               <svg width="15" height="15" viewBox="0 0 24 24" fill="white"><path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v9a2 2 0 0 1-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
             </div>`,
      className:  "",
      iconSize:   [30, 30],
      iconAnchor: [15, 15],
    });

    if (markersRef.current[item.id]) {
      markersRef.current[item.id].setLatLng(latlng);
    } else {
      const marker = L.marker(latlng, { icon: carIcon })
        .addTo(mapInstance.current)
        .bindPopup(`
          <div style="font-family:sans-serif;min-width:160px;padding:4px 0">
            <p style="font-weight:700;font-size:13px;margin:0 0 2px">${item.tipe_mobil}</p>
            <p style="font-size:11px;color:#6b7280;margin:0 0 4px">${item.plat_nomor}</p>
            <span style="display:inline-block;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:600;background:${isActive ? "#fee2e2" : "#dcfce7"};color:${isActive ? "#dc2626" : "#059669"}">
              ${isActive ? "Terpakai" : "Tersedia"}
            </span>
            <p style="font-size:10px;color:#9ca3af;margin-top:6px">⚠️ Posisi bersifat demo</p>
          </div>
        `);
      marker.on("click", () => setSelected(item));
      markersRef.current[item.id] = marker;
    }
  };

  // ── Socket realtime (siap pakai saat GPS terpasang) ──
  useEffect(() => {
    const handler = (data) => {
      setLastUpdate(new Date());
      // Nanti saat GPS terpasang, update marker di sini
    };
    socket.on("locationUpdated", handler);
    return () => socket.off("locationUpdated", handler);
  }, []);

  const fokusKendaraan = (item) => {
    mapInstance.current?.flyTo([item.latitude, item.longitude], 17, { duration: 0.8 });
    setSelected(item);
    markersRef.current[item.id]?.openPopup();
  };

  return (
    <div className="flex flex-col gap-3" style={{ height: "calc(100vh - 88px)" }}>

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl" style={{ background: "linear-gradient(135deg,#0f766e,#0284c7)" }}>
            <MapPin size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-gray-800">Peta GPS Kendaraan</h1>
            <p className="text-xs text-gray-500">Monitoring lokasi kendaraan operasional</p>
          </div>
        </div>

        <div className="flex items-center gap-2">

          <button
            onClick={() => setLastUpdate(new Date())}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border hover:bg-gray-50 transition text-gray-600">
            <RefreshCw size={12} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* MAIN: Peta + Panel */}
      <div className="flex-1 flex gap-3 min-h-0">

        {/* PETA */}
        <div className="flex-1 bg-white rounded-2xl shadow border overflow-hidden relative min-h-0">
          <div ref={mapRef} style={{ width: "100%", height: "100%" }} />

          {/* Watermark */}
          <div className="absolute bottom-2 left-2 z-[1000]">
            <div className="bg-white/90 rounded-lg px-2 py-1 text-[10px] text-gray-500 shadow">
              Diperbarui: {lastUpdate.toLocaleTimeString("id-ID")} · Posisi bersifat demo
            </div>
          </div>
        </div>

        {/* PANEL KENDARAAN */}
        <div className="w-56 lg:w-64 bg-white rounded-2xl shadow border flex flex-col min-h-0 hidden md:flex">
          <div className="px-3 py-3 border-b">
            <h3 className="text-sm font-semibold text-gray-800">Daftar Kendaraan</h3>
            <p className="text-[10px] text-gray-400">Klik untuk fokus di peta</p>
          </div>

          {/* Kantor PLN */}
          <div
            onClick={() => mapInstance.current?.flyTo([PLN_LAT, PLN_LNG], 16, { duration: 0.8 })}
            className="mx-2 mt-2 rounded-xl border border-teal-200 bg-teal-50 p-2.5 cursor-pointer hover:bg-teal-100 transition">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 bg-teal-600">
                <MapPin size={13} className="text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-teal-800 text-xs truncate">PLN UP3 Pekanbaru</p>
                <p className="text-[10px] text-teal-600 truncate">Jl. Dr. Setia Budhi No.57</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5 mt-1">
            {DEMO_MOBIL.map((item) => {
              const isActive = item.status === "terpakai";
              const isSel    = selected?.id === item.id;
              return (
                <div key={item.id}
                  onClick={() => fokusKendaraan(item)}
                  className={`rounded-xl border p-2.5 cursor-pointer transition ${
                    isSel ? "border-teal-400 bg-teal-50" : "hover:bg-gray-50"
                  }`}>
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${isActive ? "bg-red-100" : "bg-emerald-100"}`}>
                      <Car size={13} className={isActive ? "text-red-600" : "text-emerald-600"} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 text-xs truncate">{item.plat_nomor}</p>
                      <p className="text-[10px] text-gray-400 truncate">{item.tipe_mobil}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${isActive ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"}`}>
                      {isActive ? "Terpakai" : "Tersedia"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>


          </div>
        </div>
      </div>
  );
}