export const API_PREFIX = '/api/v1';

export const ROLES = {
  OWNER: 'owner',
  STAFF: 'staff',
  RIDER: 'rider',
  CUSTOMER: 'customer',
};

export const STAFF_ROLES = {
  CASHIER: 'cashier',
  DISPATCHER: 'dispatcher',
  AUDITOR: 'auditor',
};

export function getRoleHomePath(role) {
  switch (role) {
    case ROLES.OWNER:
      return '/admin/dashboard';
    case ROLES.STAFF:
      return '/staff/dashboard';
    case ROLES.RIDER:
      return '/rider/dashboard';
    case ROLES.CUSTOMER:
      return '/citizen/dashboard';
    default:
      return '/login';
  }
}

export const ORDER_STATUSES = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const PAYMENT_STATUSES = {
  UNPAID: 'Unpaid',
  PARTIAL: 'Partial',
  PAID: 'Paid',
  FREE: 'Free',
};

export const DELIVERY_STATUSES = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export const DEPOSIT_STATUSES = {
  HELD: 'Held',
  REFUNDED: 'Refunded',
};

export const GALLON_TYPES = ['Purified', 'Mineral', 'Alkaline'];

export const DEFAULT_DEPOSIT_RATE = 150;

export const PESO_FORMATTER = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

export function formatPeso(amount) {
  return PESO_FORMATTER.format(amount || 0);
}
