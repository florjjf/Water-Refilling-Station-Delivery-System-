const { getSupabase } = require('../config/db');
const { signAccessToken } = require('../helpers/authHelper');

const DEFAULT_PRODUCTS = [
  { gallon_type: 'Purified', price: 30, stock_quantity: 120 },
  { gallon_type: 'Mineral', price: 35, stock_quantity: 85 },
  { gallon_type: 'Alkaline', price: 45, stock_quantity: 50 },
];

const FALLBACK_STORES = [
  {
    store_id: 'store-aguavita-b10',
    name: 'AguaVita Station — Brgy. 10 Impalambong',
    description: 'Flagship purified, mineral & alkaline water refilling station with fast doorstep delivery.',
    barangay: 'Barangay 10 (Impalambong)',
    address: 'Purok 5, Barangay 10, Impalambong, Malaybalay City',
    lat: 8.1575,
    lng: 125.1277,
    contact_number: '0917 555 0100',
    is_active: true,
    products: DEFAULT_PRODUCTS,
  },
  {
    store_id: 'store-crystal-casisang',
    name: 'Crystal Spring Refilling Hub — Casisang',
    description: '24-stage purified & mineral gallon refills serving Casisang and San Jose.',
    barangay: 'Casisang',
    address: 'Fortich St., Casisang, Malaybalay City',
    lat: 8.1415,
    lng: 125.1345,
    contact_number: '0917 555 0202',
    is_active: true,
    products: [
      { gallon_type: 'Purified', price: 28, stock_quantity: 95 },
      { gallon_type: 'Mineral', price: 35, stock_quantity: 70 },
      { gallon_type: 'Alkaline', price: 48, stock_quantity: 40 },
    ],
  },
  {
    store_id: 'store-bukidnon-sumpong',
    name: 'Mount Kitanglad Pure Drops — Sumpong',
    description: 'Fresh mountain-filtered alkaline and purified water delivery in Sumpong & Kalasungay.',
    barangay: 'Sumpong',
    address: 'Sayre Hwy, Sumpong, Malaybalay City',
    lat: 8.1722,
    lng: 125.1188,
    contact_number: '0917 555 0303',
    is_active: true,
    products: [
      { gallon_type: 'Purified', price: 30, stock_quantity: 110 },
      { gallon_type: 'Mineral', price: 34, stock_quantity: 90 },
      { gallon_type: 'Alkaline', price: 45, stock_quantity: 60 },
    ],
  },
  {
    store_id: 'store-poblacion-b2',
    name: 'Poblacion AquaCare — Barangay 2',
    description: 'Downtown Malaybalay City quick-dispatch 5-gallon water refills.',
    barangay: 'Barangay 2',
    address: 'Bonifacio Dr., Barangay 2, Malaybalay City',
    lat: 8.1592,
    lng: 125.1258,
    contact_number: '0917 555 0404',
    is_active: true,
    products: DEFAULT_PRODUCTS,
  },
];

function haversineKm(lat1, lng1, lat2, lng2) {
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

async function listStores({ lat = null, lng = null } = {}) {
  const sb = getSupabase();
  let dbStores = [];
  let dbGallons = [];

  try {
    const { data, error } = await sb
      .from('stores')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) dbStores = data;
  } catch {
    dbStores = [];
  }

  try {
    const { data } = await sb.from('gallons').select('*');
    if (Array.isArray(data)) dbGallons = data;
  } catch {
    dbGallons = [];
  }

  const combined = dbStores.length > 0 ? [...dbStores, ...FALLBACK_STORES] : FALLBACK_STORES;

  const enriched = combined.map((s) => {
    const storeProducts = dbGallons.filter((g) => String(g.store_id) === String(s.store_id));
    const products = storeProducts.length > 0 ? storeProducts : s.products || (dbGallons.length > 0 ? dbGallons : DEFAULT_PRODUCTS);
    const distance_km = lat !== null && lng !== null ? haversineKm(lat, lng, s.lat, s.lng) : null;
    return {
      ...s,
      distance_km,
      products,
    };
  });

  if (lat !== null && lng !== null) {
    enriched.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
  }

  return enriched;
}

async function getMyStore(userId) {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('stores')
      .select('*')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch {
    return null;
  }
}

async function createStore({ ownerUserId, name, bir_id, ewallet_qr_url, access_code, description, barangay, address, lat, lng, contact_number }) {
  if (!name || !String(name).trim()) {
    const err = new Error('Store name is required.');
    err.statusCode = 400;
    throw err;
  }
  const cleanCode = String(access_code || '').trim() || String(Math.floor(100000 + Math.random() * 900000));
  if (!/^\d{6}$/.test(cleanCode)) {
    const err = new Error('Master Store Code must be exactly 6 digits.');
    err.statusCode = 400;
    throw err;
  }
  const sb = getSupabase();
  let { data: store, error } = await sb
    .from('stores')
    .insert({
      owner_user_id: ownerUserId,
      name: String(name).trim(),
      bir_id: bir_id ? String(bir_id).trim() : null,
      ewallet_qr_url: ewallet_qr_url || null,
      access_code: cleanCode,
      description: description || 'Clean, safe drinking water refilling station & delivery.',
      barangay: barangay || 'Barangay 10 (Impalambong)',
      address: address || 'Malaybalay City, Bukidnon',
      lat: Number(lat) || 8.1575,
      lng: Number(lng) || 125.1277,
      contact_number: contact_number || '',
      is_active: true,
    })
    .select()
    .single();
  if (error && error.code === '42703') {
    ({ data: store, error } = await sb
      .from('stores')
      .insert({
        owner_user_id: ownerUserId,
        name: String(name).trim(),
        description: description || 'Clean, safe drinking water refilling station & delivery.',
        barangay: barangay || 'Barangay 10 (Impalambong)',
        address: address || 'Malaybalay City, Bukidnon',
        lat: Number(lat) || 8.1575,
        lng: Number(lng) || 125.1277,
        contact_number: contact_number || '',
        is_active: true,
      })
      .select()
      .single());
  }
  if (error) throw error;

  // Seed default gallon products for this new store
  try {
    await sb.from('gallons').insert(
      DEFAULT_PRODUCTS.map((p) => ({
        gallon_type: p.gallon_type,
        price: p.price,
        stock_quantity: p.stock_quantity,
        low_stock_threshold: 20,
        store_id: store.store_id,
      }))
    );
  } catch {
    // Non-fatal if store_id isn't on gallons yet
  }

  // Promote store creator to 'owner' and issue refreshed session token
  let updatedUser = null;
  let refreshedToken = null;
  try {
    const { data: u } = await sb
      .from('users')
      .update({ role: 'owner' })
      .eq('id', ownerUserId)
      .select()
      .single();
    if (u) {
      updatedUser = u;
      refreshedToken = signAccessToken(u);
    }
  } catch {
    // Non-fatal
  }

  return { store, user: updatedUser, token: refreshedToken };
}

async function verifyStoreCode(storeId, code, actorUser = null, targetRole = null) {
  const clean = String(code || '').trim();
  if (!/^\d{6}$/.test(clean)) {
    const err = new Error('Enter a valid 6-digit master store code.');
    err.statusCode = 400;
    throw err;
  }

  let verifiedStore = null;
  if (String(storeId).startsWith('store-')) {
    const demo = FALLBACK_STORES.find((s) => s.store_id === storeId);
    if (!demo) {
      const err = new Error('Store not found.');
      err.statusCode = 404;
      throw err;
    }
    if (clean !== '123456') {
      const err = new Error('Invalid 6-digit master store code. (Demo store code is 123456)');
      err.statusCode = 403;
      throw err;
    }
    verifiedStore = demo;
  } else {
    const sb = getSupabase();
    const { data: store, error } = await sb.from('stores').select('*').eq('store_id', storeId).maybeSingle();
    if (error) throw error;
    if (!store) {
      const err = new Error('Store not found.');
      err.statusCode = 404;
      throw err;
    }
    const expected = String(store.access_code || '123456').trim();
    if (clean !== expected) {
      const err = new Error('Invalid 6-digit master store code.');
      err.statusCode = 403;
      throw err;
    }
    verifiedStore = store;
  }

  // Issue a store-scoped session role when entering Store Owner / Store Staff / Store Rider
  let updatedUser = null;
  let token = null;
  if (actorUser && targetRole) {
    const { switchMyRole } = require('./auth.service');
    const mappedRole =
      targetRole === 'store_owner' ? 'owner' : targetRole === 'store_staff' ? 'staff' : 'rider';
    try {
      const switched = await switchMyRole(actorUser.id || actorUser._id, mappedRole);
      updatedUser = switched.user;
      token = switched.token;
    } catch {
      // Non-fatal
    }
  }

  return { verified: true, store: verifiedStore, user: updatedUser, token };
}

async function updateStore(storeId, updates) {
  const sb = getSupabase();
  const allowed = {};
  ['name', 'bir_id', 'ewallet_qr_url', 'access_code', 'description', 'barangay', 'address', 'lat', 'lng', 'contact_number', 'is_active'].forEach((k) => {
    if (updates[k] !== undefined) allowed[k] = updates[k];
  });
  const { data, error } = await sb.from('stores').update(allowed).eq('store_id', storeId).select().single();
  if (error) throw error;
  return data;
}

async function deleteStore(storeId) {
  const sb = getSupabase();
  const { error } = await sb.from('stores').delete().eq('store_id', storeId);
  if (error) throw error;
}

module.exports = {
  listStores,
  getMyStore,
  createStore,
  verifyStoreCode,
  updateStore,
  deleteStore,
};
