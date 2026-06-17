// src/utils/formatWaktu.js
export function formatWaktu(isoString) {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}


export function formatWaktuShort(isoString) {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}


export function formatTanggal(isoString) {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}


export function formatJam(isoString) {
  if (!isoString) return "-";
  return (
    new Date(isoString).toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}


export function hitungDurasi(waktuMulai, waktuSelesai) {
  if (!waktuMulai || !waktuSelesai) return "-";
  const diff = new Date(waktuSelesai) - new Date(waktuMulai);
  if (diff <= 0) return "-";

  const totalMenit = Math.floor(diff / (1000 * 60));
  const totalJam = Math.floor(totalMenit / 60);
  const totalHari = Math.floor(totalJam / 24);

  if (totalHari > 0) {
    const sisaJam = totalJam % 24;
    return sisaJam > 0 ? `${totalHari} hari ${sisaJam} jam` : `${totalHari} hari`;
  }
  if (totalJam > 0) {
    const sisaMenit = totalMenit % 60;
    return sisaMenit > 0
      ? `${totalJam} jam ${sisaMenit} menit`
      : `${totalJam} jam`;
  }
  return `${totalMenit} menit`;
}