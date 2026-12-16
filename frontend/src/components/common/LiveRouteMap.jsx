import React, { useState } from 'react';
import { formatFullDateTime } from '../../utils/normalizers';
import { MALAYBALAY_BARANGAYS } from '../../utils/malaybalayLocations';
import { StatusTag } from './UI';

const STATION_CENTER = { lat: 8.1575, lng: 125.1277, name: 'AguaVita Station (Brgy. 10)' };

// Map bounding box covering Malaybalay City barangays
const BOUNDS = {
  minLat: 8.115,
  maxLat: 8.195,
  minLng: 125.102,
  maxLng: 125.155,
};

function project(lat, lng, width = 760, height = 300) {
  const clampedLat = Math.max(BOUNDS.minLat, Math.min(BOUNDS.maxLat, Number(lat)));
  const clampedLng = Math.max(BOUNDS.minLng, Math.min(BOUNDS.maxLng, Number(lng)));
  const x = ((clampedLng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * (width - 80) + 40;
  const y = height - (((clampedLat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * (height - 64) + 32);
  return { x, y };
}

function resolveAddressCoords(addressText = '', fallbackIndex = 0) {
  const lower = String(addressText || '').toLowerCase();
  const matched = MALAYBALAY_BARANGAYS.find((b) => lower.includes(b.name.toLowerCase()));
  if (matched) return { lat: matched.lat, lng: matched.lng };
  // Deterministic spread around Malaybalay City if barangay text isn't explicit
  const preset = MALAYBALAY_BARANGAYS[(fallbackIndex * 3 + 2) % MALAYBALAY_BARANGAYS.length];
  return { lat: preset.lat, lng: preset.lng };
}

function calcDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function formatEtaLabel(km, status) {
  if (status === 'Delivered') return 'Arrived (Delivered)';
  if (status === 'Cancelled') return 'Cancelled';
  const mins = Math.max(3, Math.round((Number(km || 0) / 25) * 60) + 2);
  return `Est. arrival in ~${mins} min(s) (${km} km)`;
}

/**
 * LiveRouteMap renders:
 *  - Station HQ pin
 *  - Rider live GPS pin(s)
 *  - Delivery location indicators (pins + route lines) for active orders/deliveries
 */
export function LiveRouteMap({
  rider = null,
  destination = null,
  riders = [],
  deliveries = [],
  title = 'Live GPS & Delivery Route Map',
}) {
  const [selectedPin, setSelectedPin] = useState(null);

  const riderLat = Number(rider?.current_lat);
  const riderLng = Number(rider?.current_lng);
  const hasSingleRiderGps = Number.isFinite(riderLat) && Number.isFinite(riderLng);

  // Build rider pins
  const riderPins = [];
  if (rider) {
    riderPins.push({
      id: rider.rider_id || 'self',
      name: rider.name || 'You (Rider)',
      lat: hasSingleRiderGps ? riderLat : STATION_CENTER.lat,
      lng: hasSingleRiderGps ? riderLng : STATION_CENTER.lng,
      live: hasSingleRiderGps,
      isActive: rider.is_active !== false,
      updatedAt: rider.location_updated_at,
    });
  }
  (riders || []).forEach((r, idx) => {
    const rLat = Number(r.current_lat);
    const rLng = Number(r.current_lng);
    const live = Number.isFinite(rLat) && Number.isFinite(rLng);
    riderPins.push({
      id: r.rider_id || `r-${idx}`,
      name: r.name,
      lat: live ? rLat : STATION_CENTER.lat + idx * 0.002,
      lng: live ? rLng : STATION_CENTER.lng + idx * 0.002,
      live,
      isActive: r.is_active !== false,
      updatedAt: r.location_updated_at,
    });
  });

  // Build delivery destination pins
  const deliveryPins = [];
  if (destination) {
    const dLat = Number(destination.lat);
    const dLng = Number(destination.lng);
    const resolved =
      Number.isFinite(dLat) && Number.isFinite(dLng)
        ? { lat: dLat, lng: dLng }
        : resolveAddressCoords(destination.address, 0);
    deliveryPins.push({
      id: 'dest-single',
      label: destination.label || 'Delivery Location',
      address: destination.address || 'Customer Address',
      status: destination.status || 'Assigned',
      lat: resolved.lat,
      lng: resolved.lng,
    });
  }

  (deliveries || [])
    .filter((d) => !['Delivered', 'Cancelled'].includes(d.status || d.delivery_status))
    .slice(0, 12)
    .forEach((d, idx) => {
      const addr = d.customerAddress || d.customers?.address || d.orders?.customers?.address || '';
      const rawLat = Number(d.delivery_lat ?? d.orders?.delivery_lat);
      const rawLng = Number(d.delivery_lng ?? d.orders?.delivery_lng);
      const coords =
        Number.isFinite(rawLat) && Number.isFinite(rawLng)
          ? { lat: rawLat, lng: rawLng }
          : resolveAddressCoords(addr, idx);
      deliveryPins.push({
        id: d.id || d.delivery_id || `del-${idx}`,
        label: `#${d.orderNumber || d.deliveryNumber || idx + 1}`,
        customer: d.customerName || d.customers?.name || 'Customer',
        address: addr || 'Malaybalay City',
        gallons: d.totalGallons || d.orders?.quantity || 0,
        status: d.status || d.delivery_status || 'Pending',
        lat: coords.lat,
        lng: coords.lng,
      });
    });

  const primaryRider = riderPins[0] || { lat: STATION_CENTER.lat, lng: STATION_CENTER.lng };
  const osmUrl = `https://www.openstreetmap.org/?mlat=${primaryRider.lat}&mlon=${primaryRider.lng}#map=15/${primaryRider.lat}/${primaryRider.lng}`;
  const stationPt = project(STATION_CENTER.lat, STATION_CENTER.lng);

  return (
    <div className="card" style={{ padding: '1rem', marginTop: '0.75rem', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{title}</h3>
          <small style={{ color: 'var(--text-muted)' }}>
            {hasSingleRiderGps
              ? `Live GPS: ${riderLat.toFixed(5)}, ${riderLng.toFixed(5)} · Updated ${formatFullDateTime(rider.location_updated_at)}`
              : `${deliveryPins.length} active delivery pin(s) plotted in Malaybalay City`}
            {destination && deliveryPins[0]
              ? ` · ${formatEtaLabel(calcDistanceKm(primaryRider.lat, primaryRider.lng, deliveryPins[0].lat, deliveryPins[0].lng), destination.status)}`
              : ''}
          </small>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.8rem' }}>
          <span>● Station</span>
          <span style={{ color: '#0284c7' }}>● Rider GPS</span>
          <span style={{ color: '#dc2626' }}>▼ Deliver To (Order Pin)</span>
          <a href={osmUrl} target="_blank" rel="noreferrer" className="btn-outline">
            Open OpenStreetMap ↗
          </a>
        </div>
      </div>

      <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)', background: 'var(--bg-subtle, #0f172a)' }}>
        <svg viewBox="0 0 760 300" style={{ width: '100%', height: '270px', display: 'block' }} role="img" aria-label={title}>
          {/* Subtle coordinate grid */}
          {[60, 120, 180, 240].map((gy) => (
            <line key={`gy-${gy}`} x1="0" y1={gy} x2="760" y2={gy} stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
          ))}
          {[120, 240, 360, 480, 600, 720].map((gx) => (
            <line key={`gx-${gx}`} x1={gx} y1="0" x2={gx} y2="300" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
          ))}

          {/* Main Malaybalay Sayre Highway reference line */}
          <path d="M 110 270 Q 340 165 650 40" fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="4" strokeDasharray="8 6" />
          <text x="530" y="34" fill="rgba(148,163,184,0.75)" fontSize="10">Malaybalay City Grid</text>

          {/* Dashed route lines from primary rider to each delivery location pin */}
          {deliveryPins.map((dp) => {
            const rPt = project(primaryRider.lat, primaryRider.lng);
            const dPt = project(dp.lat, dp.lng);
            return (
              <line
                key={`route-${dp.id}`}
                x1={rPt.x}
                y1={rPt.y}
                x2={dPt.x}
                y2={dPt.y}
                stroke="#38bdf8"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
            );
          })}

          {/* Station HQ Marker */}
          <g transform={`translate(${stationPt.x}, ${stationPt.y})`}>
            <circle r="7" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
            <text x="10" y="4" fill="#94a3b8" fontSize="10" fontWeight="bold">Station HQ</text>
          </g>

          {/* Rider GPS Markers */}
          {riderPins.map((rp) => {
            const pt = project(rp.lat, rp.lng);
            return (
              <g
                key={`rider-${rp.id}`}
                transform={`translate(${pt.x}, ${pt.y})`}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedPin({ type: 'Rider', ...rp })}
              >
                <circle r="13" fill="rgba(2,132,199,0.25)" />
                <circle r="7" fill={rp.isActive ? '#0284c7' : '#64748b'} stroke="#ffffff" strokeWidth="2" />
                <text x="11" y="-8" fill="#38bdf8" fontSize="11" fontWeight="bold">
                  {rp.name}{rp.live ? ' (Live)' : ''}
                </text>
              </g>
            );
          })}

          {/* Delivery Order Location Indicator Pins */}
          {deliveryPins.map((dp, idx) => {
            const pt = project(dp.lat, dp.lng);
            return (
              <g
                key={`del-${dp.id}`}
                transform={`translate(${pt.x}, ${pt.y})`}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedPin({ type: 'Delivery', ...dp })}
              >
                <polygon points="0,0 -8,-18 8,-18" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
                <circle cx="0" cy="-18" r="7" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                <text x="0" y="-15" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">
                  {idx + 1}
                </text>
                <text x="11" y="-12" fill="#fca5a5" fontSize="10.5" fontWeight="bold">
                  {dp.label} {dp.customer ? `· ${dp.customer}` : ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Pin or Delivery List */}
      {selectedPin && (
        <div className="card" style={{ padding: '0.65rem 0.85rem', marginTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ fontSize: '0.88rem' }}>
            <strong>{selectedPin.type === 'Rider' ? `Rider: ${selectedPin.name}` : `Deliver To ${selectedPin.label} (${selectedPin.customer || ''})`}</strong>
            <div style={{ color: 'var(--text-muted)' }}>
              {selectedPin.address || (selectedPin.live ? `GPS: ${selectedPin.lat.toFixed(5)}, ${selectedPin.lng.toFixed(5)}` : 'Station Area')}
              {selectedPin.gallons ? ` · ${selectedPin.gallons} gallon(s)` : ''}
              {selectedPin.type === 'Delivery' && primaryRider
                ? ` · ${formatEtaLabel(calcDistanceKm(primaryRider.lat, primaryRider.lng, selectedPin.lat, selectedPin.lng), selectedPin.status)}`
                : ''}
            </div>
          </div>
          <button type="button" className="action-link" onClick={() => setSelectedPin(null)}>Close</button>
        </div>
      )}

      {deliveryPins.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.65rem' }}>
          {deliveryPins.map((dp, idx) => (
            <button
              key={`chip-${dp.id}`}
              type="button"
              className="card"
              onClick={() => setSelectedPin({ type: 'Delivery', ...dp })}
              style={{ padding: '0.45rem 0.7rem', textAlign: 'left', cursor: 'pointer', fontSize: '0.82rem' }}
            >
              <strong>#{idx + 1} {dp.label}</strong> · {dp.customer || dp.status}
              <div style={{ color: 'var(--text-muted)' }}>{dp.address}</div>
            </button>
          ))}
        </div>
      )}

      {riders.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.65rem' }}>
          {riders.map((r) => {
            const hasGps = Number.isFinite(Number(r.current_lat)) && Number.isFinite(Number(r.current_lng));
            return (
              <div
                key={r.rider_id}
                className="card"
                style={{ padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}
              >
                <strong>{r.name}</strong> <StatusTag status={r.is_active === false ? 'Inactive' : 'Active'} />
                <div style={{ color: 'var(--text-muted)', marginTop: '2px' }}>
                  {hasGps ? `${Number(r.current_lat).toFixed(4)}, ${Number(r.current_lng).toFixed(4)}` : 'Waiting for GPS ping'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
