// src/components/admin/MiniMap.jsx
import { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import api from "../../api/axios";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const icon = new L.Icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function RecenterMap({ gpsData }) {
  const map = useMap();

  useEffect(() => {
    if (gpsData.length > 0) {
      const latest = gpsData[0];
      map.setView([latest.latitude, latest.longitude], 13);
    }
  }, [gpsData, map]);

  return null;
}

export default function MiniMap() {
  const [gpsData, setGpsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchGPS = useCallback(async () => {
    try {
      const res = await api.get("/gps");

      if (res.data?.data) {
        setGpsData(res.data.data);
      }
    } catch (err) {
      console.error("Gagal ambil GPS:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGPS();

    const interval = setInterval(fetchGPS, 15000); // 15 detik

    return () => clearInterval(interval);
  }, [fetchGPS]);

  return (
    <div className="w-full h-full rounded overflow-hidden">
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <p>Loading map...</p>
        </div>
      ) : (
        <MapContainer
          center={[-0.5071, 101.4478]}
          zoom={12}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <RecenterMap gpsData={gpsData} />

          {gpsData.map((item) => (
            <Marker
              key={item.id}
              position={[item.latitude, item.longitude]}
              icon={icon}
            >
              <Popup>
                <b>Mobil ID:</b> {item.mobil_id} <br />
                <b>Latitude:</b> {item.latitude} <br />
                <b>Longitude:</b> {item.longitude}
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      )}
    </div>
  );
}