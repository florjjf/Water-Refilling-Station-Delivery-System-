const { getSupabase } = require('../config/db');
const { ROLES } = require('../config/constants');
const { logAudit } = require('../helpers/auditLogger');

// In-memory fallback buffer so special order requests appear immediately even if audit_logs isn't migrated yet
const memorySpecialRequests = [];

async function createSpecialOrderRequest({ user, store_id = null, store_name = 'AguaVita Store', message, customer_address = '' }) {
  if (!message || !String(message).trim()) {
    const err = new Error('Please enter a message for the seller.');
    err.statusCode = 400;
    throw err;
  }

  const item = {
    id: `special-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    store_id,
    store_name: store_name || 'AguaVita Store',
    customer_name: user?.full_name || user?.email || 'Customer',
    customer_email: user?.email || '',
    customer_address: customer_address || user?.address || 'Outside Malaybalay City',
    message: String(message).trim(),
    created_at: new Date().toISOString(),
  };

  memorySpecialRequests.unshift(item);
  if (memorySpecialRequests.length > 30) memorySpecialRequests.pop();

  await logAudit({
    action: 'SPECIAL_ORDER_REQUEST',
    actorId: user?.id || user?._id || null,
    targetId: store_id || 'marketplace',
    details: item,
  });

  return item;
}

async function getNotificationsForUser(user) {
  const sb = getSupabase();
  const notifications = [];

  if ([ROLES.OWNER, ROLES.STAFF].includes(user.role)) {
    // Include Special Order Requests from outside-Malaybalay customers
    let specialRows = [];
    try {
      const { data: auditSpecial } = await sb
        .from('audit_logs')
        .select('*')
        .eq('action', 'SPECIAL_ORDER_REQUEST')
        .order('created_at', { ascending: false })
        .limit(10);
      if (Array.isArray(auditSpecial) && auditSpecial.length > 0) {
        specialRows = auditSpecial.map((row) => ({
          id: `special-${row.audit_id}`,
          ...(row.details || {}),
          created_at: row.created_at,
        }));
      }
    } catch {
      specialRows = [];
    }
    const mergedSpecial = specialRows.length > 0 ? specialRows : memorySpecialRequests;
    mergedSpecial.slice(0, 10).forEach((sp) => {
      notifications.push({
        id: sp.id,
        type: 'warning',
        icon: 'message-square',
        title: `Special Order Request (${sp.store_name || 'Store'})`,
        message: `${sp.customer_name || 'Customer'} (${sp.customer_address || 'Outside Malaybalay'}): "${sp.message}"`,
        link: '/staff/orders',
        createdAt: sp.created_at,
      });
    });

    const [gallonsRes, pendingOrdersRes, unassignedDelRes, unpaidOrdersRes] = await Promise.all([
      sb.from('gallons').select('gallon_id, gallon_type, stock_quantity, low_stock_threshold'),
      sb
        .from('orders')
        .select('order_id, order_number, order_date, customers(name)')
        .eq('order_status', 'Pending')
        .order('order_date', { ascending: false })
        .limit(5),
      sb
        .from('deliveries')
        .select('delivery_id, delivery_number, created_at, orders(order_number)')
        .is('rider_id', null)
        .neq('delivery_status', 'Cancelled')
        .order('created_at', { ascending: false })
        .limit(5),
      sb
        .from('orders')
        .select('order_id, order_number, total_amount, amount_paid, payment_status, order_date, customers(name)')
        .in('payment_status', ['Unpaid', 'Partial'])
        .neq('order_status', 'Cancelled')
        .order('order_date', { ascending: false })
        .limit(5),
    ]);

    (gallonsRes.data || []).forEach((g) => {
      const threshold = Number(g.low_stock_threshold ?? 20);
      if (Number(g.stock_quantity || 0) <= threshold) {
        notifications.push({
          id: `low-stock-${g.gallon_id}`,
          type: 'warning',
          icon: 'droplet',
          title: `Low stock: ${g.gallon_type}`,
          message: `Only ${g.stock_quantity} filled gallons remaining (threshold ${threshold}).`,
          link: '/staff/gallons',
          createdAt: new Date().toISOString(),
        });
      }
    });

    (pendingOrdersRes.data || []).forEach((o) => {
      notifications.push({
        id: `pending-order-${o.order_id}`,
        type: 'info',
        icon: 'shopping-bag',
        title: `New order #${o.order_number || o.order_id}`,
        message: `${o.customers?.name || 'Customer'} placed an order awaiting dispatch.`,
        link: `/staff/orders/${o.order_id}`,
        createdAt: o.order_date,
      });
    });

    (unassignedDelRes.data || []).forEach((d) => {
      notifications.push({
        id: `unassigned-del-${d.delivery_id}`,
        type: 'warning',
        icon: 'truck',
        title: `Unassigned delivery #${d.delivery_number || d.delivery_id}`,
        message: `Order #${d.orders?.order_number || '—'} needs a rider assigned.`,
        link: '/staff/deliveries',
        createdAt: d.created_at,
      });
    });

    (unpaidOrdersRes.data || []).forEach((o) => {
      const bal = Math.max(0, Number(o.total_amount || 0) - Number(o.amount_paid || 0));
      if (bal > 0) {
        notifications.push({
          id: `unpaid-order-${o.order_id}`,
          type: 'info',
          icon: 'credit-card',
          title: `Balance due on #${o.order_number || o.order_id}`,
          message: `${o.customers?.name || 'Customer'} has ₱${bal.toFixed(2)} remaining.`,
          link: '/staff/payments',
          createdAt: o.order_date,
        });
      }
    });
  } else if (user.role === ROLES.RIDER) {
    if (!user.rider_id) {
      notifications.push({
        id: 'rider-unlinked',
        type: 'warning',
        icon: 'alert-circle',
        title: 'Rider profile not linked',
        message: 'Ask your station owner to link your account to a rider profile.',
        link: '/rider/dashboard',
        createdAt: new Date().toISOString(),
      });
    } else {
      const { data: deliveries } = await sb
        .from('deliveries')
        .select('delivery_id, delivery_number, delivery_status, delivery_date, orders(order_number, customers(name, address))')
        .eq('rider_id', user.rider_id)
        .order('delivery_date', { ascending: false })
        .limit(10);

      (deliveries || []).forEach((d) => {
        const customerName = d.orders?.customers?.name || 'Customer';
        const isDone = d.delivery_status === 'Delivered';
        notifications.push({
          id: `rider-del-${d.delivery_id}-${d.delivery_status}`,
          type: isDone ? 'success' : 'info',
          icon: 'truck',
          title: isDone
            ? `Delivered #${d.delivery_number || d.delivery_id}`
            : `Delivery #${d.delivery_number || d.delivery_id} (${d.delivery_status})`,
          message: `${customerName} • ${d.orders?.customers?.address || 'See delivery details'}`,
          link: '/rider/deliveries',
          createdAt: d.delivery_date,
        });
      });
    }
  } else if (user.role === ROLES.CUSTOMER) {
    if (!user.customer_id) {
      notifications.push({
        id: 'customer-unlinked',
        type: 'warning',
        icon: 'alert-circle',
        title: 'Customer profile not linked',
        message: 'Contact station staff to link your account to your customer profile.',
        link: '/citizen/profile',
        createdAt: new Date().toISOString(),
      });
    } else {
      const { data: orders } = await sb
        .from('orders')
        .select('order_id, order_number, order_status, payment_status, total_amount, amount_paid, qr_verified_at, order_date')
        .eq('customer_id', user.customer_id)
        .order('order_date', { ascending: false })
        .limit(10);

      (orders || []).forEach((o) => {
        const isDelivered = o.order_status === 'Delivered' || o.order_status === 'Completed';
        notifications.push({
          id: `cust-order-${o.order_id}-${o.order_status}`,
          type: isDelivered ? 'success' : o.order_status === 'Cancelled' ? 'warning' : 'info',
          icon: o.qr_verified_at ? 'qr-code' : 'shopping-bag',
          title: `Order #${o.order_number || o.order_id}: ${o.order_status}`,
          message: o.qr_verified_at
            ? 'Delivery QR verified and completed.'
            : isDelivered
            ? 'Your water refill order has been delivered.'
            : `Current status: ${o.order_status}. Tap to view your Order QR code.`,
          link: '/citizen/orders',
          createdAt: o.qr_verified_at || o.order_date,
        });
      });
    }
  }

  return notifications
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 15);
}

module.exports = { getNotificationsForUser, createSpecialOrderRequest };
