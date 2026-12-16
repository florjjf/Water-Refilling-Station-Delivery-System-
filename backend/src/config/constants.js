const API_PREFIX = '/api/v1';

const ROLES = {
  OWNER: 'owner',
  STAFF: 'staff',
  RIDER: 'rider',
  CUSTOMER: 'customer',
};

const STAFF_ROLES = {
  CASHIER: 'cashier',
  DISPATCHER: 'dispatcher',
  AUDITOR: 'auditor',
};

const ORDER_STATUSES = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

const PAYMENT_STATUSES = {
  UNPAID: 'Unpaid',
  PARTIAL: 'Partial',
  PAID: 'Paid',
  FREE: 'Free',
};

const DELIVERY_STATUSES = {
  PENDING: 'Pending',
  ASSIGNED: 'Assigned',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const DEPOSIT_STATUSES = {
  HELD: 'Held',
  REFUNDED: 'Refunded',
};

const STOCK_MOVEMENT_TYPES = {
  REFILL: 'Refill completed',
  DAMAGED: 'Damaged / lost',
  CORRECTION: 'Count correction',
  OPENING: 'Opening stock',
  ORDER_ALLOCATED: 'Order allocated',
};

const GALLON_SIZES = {
  FIVE_GALLON: '5-gallon refill',
  TEN_GALLON: '10-gallon refill',
};

const DEPOSIT_RATE_DEFAULT = 150;

module.exports = {
  API_PREFIX,
  ROLES,
  STAFF_ROLES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  DELIVERY_STATUSES,
  DEPOSIT_STATUSES,
  STOCK_MOVEMENT_TYPES,
  GALLON_SIZES,
  DEPOSIT_RATE_DEFAULT,
};
