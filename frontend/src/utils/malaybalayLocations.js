export const MALAYBALAY_BARANGAYS = [
  { name: 'Barangay 1', lat: 8.1579, lng: 125.1271 },
  { name: 'Barangay 2', lat: 8.1592, lng: 125.1258 },
  { name: 'Barangay 3', lat: 8.1564, lng: 125.1292 },
  { name: 'Barangay 4', lat: 8.1548, lng: 125.1264 },
  { name: 'Barangay 5', lat: 8.1536, lng: 125.1289 },
  { name: 'Barangay 6', lat: 8.1521, lng: 125.1255 },
  { name: 'Barangay 7', lat: 8.1553, lng: 125.1312 },
  { name: 'Barangay 8', lat: 8.1588, lng: 125.1325 },
  { name: 'Barangay 9', lat: 8.1612, lng: 125.1304 },
  { name: 'Barangay 10 (Impalambong)', lat: 8.1575, lng: 125.1277 },
  { name: 'Barangay 11 (Impalambong)', lat: 8.1605, lng: 125.1239 },
  { name: 'Casisang', lat: 8.1415, lng: 125.1345 },
  { name: 'Sumpong', lat: 8.1722, lng: 125.1188 },
  { name: 'Kalasungay', lat: 8.1895, lng: 125.1072 },
  { name: 'Laguitas', lat: 8.1182, lng: 125.1394 },
  { name: 'San Jose', lat: 8.1335, lng: 125.1211 },
  { name: 'Aglayan', lat: 8.0812, lng: 125.1465 },
  { name: 'Bangcud', lat: 8.0521, lng: 125.1518 },
  { name: 'Patpat', lat: 8.1684, lng: 125.1422 },
];

export const OUTSIDE_MALAYBALAY = 'Outside Malaybalay City (Other Area)';

export function isInsideMalaybalay(barangay, address = '') {
  const b = String(barangay || '').trim();
  if (b === OUTSIDE_MALAYBALAY) return false;
  if (MALAYBALAY_BARANGAYS.some((item) => item.name.toLowerCase() === b.toLowerCase())) {
    return true;
  }
  const addrLower = String(address || '').toLowerCase();
  if (addrLower && !addrLower.includes('malaybalay') && !b) {
    return false;
  }
  return true;
}

export function getBarangayCoords(barangayName) {
  const match = MALAYBALAY_BARANGAYS.find(
    (b) => b.name.toLowerCase() === String(barangayName || '').trim().toLowerCase()
  );
  return match || MALAYBALAY_BARANGAYS[9]; // Default Brgy 10 Impalambong
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const a1 = Number(lat1);
  const o1 = Number(lng1);
  const a2 = Number(lat2);
  const o2 = Number(lng2);
  if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
  const R = 6371;
  const dLat = ((a2 - a1) * Math.PI) / 180;
  const dLng = ((o2 - o1) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a1 * Math.PI) / 180) * Math.cos((a2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))).toFixed(2));
}
