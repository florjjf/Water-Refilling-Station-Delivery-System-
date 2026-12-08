const bcrypt = require('bcryptjs');
const { getSupabase } = require('../config/db');
const { config } = require('../config');

const sb = getSupabase();

async function ensureBootstrapAdmin() {
  if (!config.bootstrapAdminEmail || !config.bootstrapAdminPassword) return;

  const { data: existing, error: lookupError } = await sb
    .from('users')
    .select('id, password_hash, role')
    .eq('email', config.bootstrapAdminEmail)
    .maybeSingle();
  if (lookupError) throw lookupError;

  if (existing) {
    const passwordMatches = existing.password_hash
      ? await bcrypt.compare(config.bootstrapAdminPassword, existing.password_hash)
      : false;
    if (passwordMatches && existing.role === 'owner') return;

    const passwordHash = await bcrypt.hash(config.bootstrapAdminPassword, config.saltRounds);
    const { error } = await sb
      .from('users')
      .update({ password_hash: passwordHash, role: 'owner' })
      .eq('id', existing.id);
    if (error) throw error;
    console.log('[Seeder] Configured bootstrap owner account is ready.');
    return;
  }

  const passwordHash = await bcrypt.hash(config.bootstrapAdminPassword, config.saltRounds);
  const { error } = await sb.from('users').insert({
    full_name: config.bootstrapAdminName,
    email: config.bootstrapAdminEmail,
    password_hash: passwordHash,
    role: 'owner',
  });
  if (error) throw error;
  console.log('[Seeder] Configured bootstrap owner account created.');
}

async function ensureGallons() {
  const { data: existing } = await sb.from('gallons').select('gallon_id, gallon_type').limit(10);
  if (existing && existing.length > 0) return existing;

  const { data, error } = await sb
    .from('gallons')
    .insert([
      { gallon_type: 'Purified', price: 30, stock_quantity: 140, low_stock_threshold: 25 },
      { gallon_type: 'Mineral', price: 35, stock_quantity: 95, low_stock_threshold: 20 },
      { gallon_type: 'Alkaline', price: 45, stock_quantity: 60, low_stock_threshold: 15 },
    ])
    .select();
  if (error) throw error;
  console.log('[Seeder] Seeded gallon products.');
  return data;
}

async function ensureRiders() {
  const { data: existing } = await sb.from('riders').select('*').order('rider_id', { ascending: true });
  if (existing && existing.length > 0) return existing;

  const { data, error } = await sb
    .from('riders')
    .insert([
      { name: 'Juan Dela Cruz', contact_number: '0917 555 0101', is_active: true },
      { name: 'Marco Reyes', contact_number: '0917 555 0102', is_active: true },
    ])
    .select();
  if (error) throw error;
  console.log('[Seeder] Seeded delivery riders.');
  return data;
}

async function ensureCustomers() {
  const { data: existing } = await sb.from('customers').select('*').order('customer_id', { ascending: true });
  if (existing && existing.length > 0) return existing;

  const { data, error } = await sb
    .from('customers')
    .insert([
      {
        name: 'Maria Santos',
        contact_number: '0918 444 1001',
        address: 'Purok 2, Barangay 10, Impalambong, Malaybalay City',
      },
      {
        name: 'Pedro Villanueva',
        contact_number: '0918 444 1002',
        address: 'Fortich St., Poblacion, Malaybalay City',
      },
      {
        name: 'Elena Cruz',
        contact_number: '0918 444 1003',
        address: 'Casisang Highway, Malaybalay City',
      },
    ])
    .select();
  if (error) throw error;
  console.log('[Seeder] Seeded customers.');
  return data;
}

async function ensureRoutes(riders) {
  const { data: existing } = await sb.from('routers').select('route_id').limit(1);
  if (existing && existing.length > 0) return;

  const primaryRiderId = riders[0]?.rider_id || null;
  const secondaryRiderId = riders[1]?.rider_id || primaryRiderId;
  const { error } = await sb.from('routers').insert([
    {
      route_name: 'Impalambong North',
      route_code: 'RT-01',
      destination: 'Barangay 10, Impalambong',
      description: 'Morning & afternoon residential loop',
      rider_id: primaryRiderId,
      is_active: true,
    },
    {
      route_name: 'Poblacion Centro',
      route_code: 'RT-02',
      destination: 'Poblacion & Casisang',
      description: 'Commercial & office refills',
      rider_id: secondaryRiderId,
      is_active: true,
    },
  ]);
  if (error) throw error;
  console.log('[Seeder] Seeded delivery routes.');
}

async function ensureSettings() {
  const { data: existing } = await sb.from('settings').select('key').limit(1);
  if (existing && existing.length > 0) return;

  const { error } = await sb.from('settings').insert([
    { key: 'station_name', value: 'AguaVita Water Refilling Station', description: 'Display name for the station', is_public: true },
    { key: 'deposit_rate', value: '150', description: 'Refundable deposit per 5-gallon container (PHP)', is_public: true },
    { key: 'delivery_fee', value: '0', description: 'Standard local delivery fee (PHP)', is_public: true },
  ]);
  if (error) throw error;
  console.log('[Seeder] Seeded station settings.');
}

async function ensureInitialTransactions(customers, gallons, riders) {
  const { data: existingOrders } = await sb.from('orders').select('order_id').limit(1);
  if (existingOrders && existingOrders.length > 0) return;

  const maria = customers[0];
  const pedro = customers[1] || customers[0];
  const purified = gallons[0];
  const mineral = gallons[1] || gallons[0];
  const juan = riders[0];

  if (!maria || !purified) return;

  const { data: order1, error: oErr1 } = await sb
    .from('orders')
    .insert({
      customer_id: maria.customer_id,
      gallon_id: purified.gallon_id,
      quantity: 3,
      total_amount: 3 * Number(purified.price || 30),
      order_number: 'ORD-1001',
      order_status: 'Assigned',
      order_date: new Date().toISOString(),
      notes: 'Purified 5-gallon refill — deliver to front gate',
    })
    .select()
    .single();
  if (oErr1) throw oErr1;

  const { data: order2, error: oErr2 } = await sb
    .from('orders')
    .insert({
      customer_id: pedro.customer_id,
      gallon_id: mineral.gallon_id,
      quantity: 5,
      total_amount: 5 * Number(mineral.price || 35),
      order_number: 'ORD-1002',
      order_status: 'Delivered',
      order_date: new Date(Date.now() - 86400000).toISOString(),
      notes: 'Mineral refill for office',
    })
    .select()
    .single();
  if (oErr2) throw oErr2;

  await sb.from('deliveries').insert([
    {
      order_id: order1.order_id,
      rider_id: juan?.rider_id || null,
      delivery_number: 'DEL-1001',
      delivery_status: 'Assigned',
      delivery_date: new Date().toISOString(),
    },
    {
      order_id: order2.order_id,
      rider_id: juan?.rider_id || null,
      delivery_number: 'DEL-1002',
      delivery_status: 'Delivered',
      delivery_date: new Date(Date.now() - 86400000).toISOString(),
    },
  ]);

  await sb.from('payments').insert({
    order_id: order2.order_id,
    amount_paid: order2.total_amount,
    payment_status: 'Paid',
    payment_date: new Date(Date.now() - 86400000).toISOString(),
  });

  await sb.from('container_deposits').insert({
    customer_id: maria.customer_id,
    quantity: 3,
    deposit_amount: 450,
    deposit_status: 'Held',
    deposit_number: 'DEP-1001',
  });

  console.log('[Seeder] Seeded connected orders, deliveries, payments, and deposits.');
}

async function seed() {
  const TABLE = 'users';
  const defaultPassword = process.env.DEMO_USER_PASSWORD || 'AguaVita123!';
  const defaultHash = await bcrypt.hash(defaultPassword, config.saltRounds);

  const gallons = await ensureGallons();
  const riders = await ensureRiders();
  const customers = await ensureCustomers();
  await ensureRoutes(riders);
  await ensureSettings();
  await ensureInitialTransactions(customers, gallons, riders);

  const primaryRiderId = riders[0]?.rider_id || null;
  const primaryCustomerId = customers[0]?.customer_id || null;

  const defaultUsers = [
    { full_name: 'Station Owner', email: 'owner@aguavita.local', role: 'owner' },
    { full_name: 'Station Staff', email: 'staff@aguavita.local', role: 'staff' },
    {
      full_name: riders[0]?.name || 'Delivery Rider',
      email: 'rider@aguavita.local',
      role: 'rider',
      rider_id: primaryRiderId,
    },
    {
      full_name: customers[0]?.name || 'Customer User',
      email: 'customer@aguavita.local',
      role: 'customer',
      customer_id: primaryCustomerId,
    },
  ];

  for (const u of defaultUsers) {
    const { data: existing } = await sb
      .from(TABLE)
      .select('id, email, password_hash, customer_id, rider_id')
      .or(`email.eq.${u.email},and(role.eq.${u.role})`)
      .limit(1);

    if (existing && existing.length > 0) {
      const row = existing[0];
      const updates = {};
      if (!row.email) updates.email = u.email;
      if (!row.password_hash) updates.password_hash = defaultHash;
      if (u.rider_id && !row.rider_id) {
        updates.rider_id = u.rider_id;
        updates.full_name = u.full_name;
      }
      if (u.customer_id && !row.customer_id) {
        updates.customer_id = u.customer_id;
        updates.full_name = u.full_name;
      }

      if (Object.keys(updates).length > 0) {
        const { error: updateErr } = await sb.from(TABLE).update(updates).eq('id', row.id);
        if (updateErr) {
          console.error(`[Seeder] Error updating ${u.role}:`, updateErr.message);
        } else {
          console.log(`[Seeder] Updated & linked ${u.role}: ${row.email || u.email}`);
        }
      } else {
        console.log(`[Seeder] ${u.role} already ready: ${row.email}`);
      }
      continue;
    }

    const { data, error } = await sb
      .from(TABLE)
      .insert({ ...u, password_hash: defaultHash })
      .select()
      .single();
    if (error) {
      console.error(`[Seeder] Error creating ${u.role}:`, error.message);
    } else {
      console.log(`[Seeder] Default ${u.role} account created: ${u.email} (${data.id})`);
    }
  }

  await ensureBootstrapAdmin();
  console.log('[Seeder] Seeding complete.');
}

module.exports = { seed, ensureBootstrapAdmin };
