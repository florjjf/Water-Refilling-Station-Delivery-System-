export { getRoleHomePath } from '../config/constants';

export function formatPhoneInput(value) {
  const raw = String(value || '');
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  if (raw.trim().startsWith('+') || digits.startsWith('63')) {
    const trimmed = digits.slice(0, 12);
    const p1 = trimmed.slice(0, 2);
    const p2 = trimmed.slice(2, 5);
    const p3 = trimmed.slice(5, 8);
    const p4 = trimmed.slice(8, 12);
    return ['+' + p1, p2, p3, p4].filter(Boolean).join(' ').trim();
  }

  const trimmed = digits.slice(0, 11);
  const p1 = trimmed.slice(0, 4);
  const p2 = trimmed.slice(4, 7);
  const p3 = trimmed.slice(7, 11);
  return [p1, p2, p3].filter(Boolean).join(' ');
}

export function formatFullDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function normalizeOrder(o) {
  if (!o) return null;
  const id = o._id || o.order_id || o.id;
  const customerObj = o.customer_id && typeof o.customer_id === 'object' ? o.customer_id : o.customers;
  const items = Array.isArray(o.items) ? o.items : [];
  const totalGallons =
    items.length > 0
      ? items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
      : Number(o.quantity || o.total_gallons || 0);
  const total = Number(o.total ?? o.total_amount ?? 0);
  const amountPaid = Number(o.amount_paid ?? 0);
  const orderNumber = o.order_number || `ORD-${String(id || '').slice(0, 6)}`;
  const createdAt = o.created_at || o.order_date || null;

  return {
    ...o,
    id,
    _id: id,
    orderNumber,
    order_number: orderNumber,
    customerId: typeof o.customer_id === 'object' ? o.customer_id?.customer_id : o.customer_id,
    customer_id: customerObj || o.customer_id,
    items,
    customerName: customerObj?.name || o.customer_name || 'Walk-in / Unknown',
    customerPhone: customerObj?.phone || '',
    customerAddress: customerObj?.address || '',
    totalGallons,
    total,
    amountPaid,
    amount_paid: amountPaid,
    balance: Math.max(0, total - amountPaid),
    status: o.status || o.order_status || 'Pending',
    order_status: o.status || o.order_status || 'Pending',
    paymentStatus:
      o.payment_status ||
      (total - amountPaid <= 0 && total > 0 ? 'Paid' : amountPaid > 0 ? 'Partial' : 'Unpaid'),
    payment_status: o.payment_status ||
      (total - amountPaid <= 0 && total > 0 ? 'Paid' : amountPaid > 0 ? 'Partial' : 'Unpaid'),
    createdAt,
    created_at: createdAt,
    qrToken: o.qr_token || '',
    qr_token: o.qr_token || '',
    qrVerifiedAt: o.qr_verified_at || null,
  };
}

export function normalizeDelivery(d) {
  if (!d) return null;
  const id = d._id || d.delivery_id || d.id;
  const orderObj = d.order_id && typeof d.order_id === 'object' ? d.order_id : d.orders;
  const customerObj =
    (d.customer_id && typeof d.customer_id === 'object' ? d.customer_id : null) ||
    orderObj?.customers ||
    d.customers;
  const riderObj = d.rider_id && typeof d.rider_id === 'object' ? d.rider_id : d.riders;
  const deliveryNumber = d.delivery_number || `DEL-${String(id || '').slice(0, 6)}`;
  const status = d.status || d.delivery_status || 'Pending';
  const rawScheduled = d.scheduled_time || d.delivery_date;
  const isDateOnly =
    typeof rawScheduled === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawScheduled.trim());
  const scheduledTime = isDateOnly
    ? d.created_at || orderObj?.order_date || rawScheduled
    : rawScheduled || d.created_at || orderObj?.order_date || null;

  return {
    ...d,
    id,
    _id: id,
    deliveryNumber,
    delivery_number: deliveryNumber,
    order_id: orderObj || d.order_id,
    customer_id: customerObj || d.customer_id,
    rider_id: riderObj || d.rider_id,
    orderNumber: orderObj?.order_number || (d.order_id && typeof d.order_id !== 'object' ? d.order_id : '—'),
    customerName: customerObj?.name || d.customer_name || '—',
    customerAddress: customerObj?.address || d.delivery_address || '—',
    riderName: riderObj?.full_name || riderObj?.name || '',
    riderId: riderObj?._id || riderObj?.rider_id || (typeof d.rider_id !== 'object' ? d.rider_id : ''),
    routeName: d.route_name || riderObj?.assigned_route || '—',
    scheduledTime,
    scheduled_time: scheduledTime,
    status,
    delivery_status: status,
  };
}

export function normalizeCustomer(c) {
  if (!c) return null;
  const id = c._id || c.customer_id || c.id;
  return {
    ...c,
    id,
    _id: id,
    code: c.customer_code || (c.customer_id ? `#${c.customer_id}` : String(id || '').slice(0, 8)),
    name: c.name || 'Unnamed Customer',
    phone: c.phone || c.contact_number || '—',
    address: c.address || '—',
    totalOrders: Number(c.total_orders || 0),
    balance: Number(c.balance || 0),
    depositsHeld: Number(c.deposits_held || 0),
  };
}

export function normalizeGallon(p) {
  if (!p) return null;
  const id = p._id || p.gallon_id || p.id;
  const stock = Number(p.stock ?? p.stock_quantity ?? 0);
  const threshold = Number(p.low_stock_threshold ?? 20);
  return {
    ...p,
    id,
    _id: id,
    name: p.name || p.gallon_type || 'Water Gallon',
    size: p.size || p.gallon_size || '5-Gallon',
    code: p.code || `GAL-${String(id || '').slice(0, 4)}`,
    price: Number(p.price ?? p.price_per_gallon ?? 0),
    stock,
    stock_quantity: stock,
    threshold,
    isLow: stock <= threshold,
  };
}

export function normalizeDeposit(d) {
  if (!d) return null;
  const id = d._id || d.deposit_id || d.id;
  const customerObj = d.customer_id && typeof d.customer_id === 'object' ? d.customer_id : d.customers;
  const containers = Number(d.containers ?? d.quantity ?? 0);
  const totalAmount = Number(d.total_amount ?? d.deposit_amount ?? containers * 150);
  return {
    ...d,
    id,
    _id: id,
    deposit_id: id,
    depositNumber: d.deposit_number || `DEP-${String(id || '').slice(0, 6)}`,
    deposit_number: d.deposit_number || `DEP-${String(id || '').slice(0, 6)}`,
    customer_id: customerObj || d.customer_id,
    customerName: customerObj?.name || '—',
    containers,
    quantity: containers,
    totalAmount,
    total_amount: totalAmount,
    date: d.deposit_date || d.created_at || null,
    deposit_date: d.deposit_date || d.created_at || null,
    status: d.status || d.deposit_status || 'Held',
    deposit_status: d.status || d.deposit_status || 'Held',
  };
}

export function normalizeRider(r) {
  if (!r) return null;
  const id = r._id || r.rider_id || r.id;
  const fullName = r.full_name || r.name || 'Unnamed Rider';
  const active = r.is_active !== false && r.status !== 'Off duty' && r.status !== 'Inactive';
  return {
    ...r,
    id,
    _id: id,
    fullName,
    full_name: fullName,
    username: r.username || r.plate_number || `rider-${String(id || '').slice(0, 4)}`,
    phone: r.phone || r.contact_number || '—',
    status: active ? 'Active' : 'Inactive',
    isActive: active,
    is_active: active,
  };
}

export function normalizeRoute(r) {
  if (!r) return null;
  const id = r._id || r.route_id || r.id;
  const riderObj = r.rider_id && typeof r.rider_id === 'object' ? r.rider_id : r.riders;
  const active = r.is_active !== false;
  return {
    ...r,
    id,
    _id: id,
    name: r.name || r.route_name || 'Unnamed Route',
    code: r.route_code || `RT-${String(id || '').slice(0, 4)}`,
    route_code: r.route_code || `RT-${String(id || '').slice(0, 4)}`,
    destination: r.destination || r.area || r.barangay || '—',
    rider_id: riderObj || r.rider_id,
    riderName: riderObj?.full_name || riderObj?.name || '',
    isActive: active,
    is_active: active,
    status: active ? 'Active' : 'Inactive',
  };
}

export function normalizePayment(p) {
  if (!p) return null;
  const id = p._id || p.payment_id || p.id;
  const orderObj = p.order_id && typeof p.order_id === 'object' ? p.order_id : p.orders;
  const amount = Number(p.amount ?? p.amount_paid ?? 0);
  const status = p.status || p.payment_status || 'Paid';

  return {
    ...p,
    id,
    _id: id,
    order_id: orderObj || p.order_id,
    amount,
    amount_paid: amount,
    status,
    payment_status: status,
    payment_date: p.payment_date || p.created_at || null,
  };
}

export function exportToCsv(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
