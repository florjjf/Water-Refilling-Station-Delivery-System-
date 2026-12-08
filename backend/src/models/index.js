const User = require('./User');
const Customer = require('./Customer');
const Order = require('./Order');
const Delivery = require('./Delivery');
const Gallon = require('./Gallon');
const Route = require('./Route');
const Deposit = require('./Deposit');
const Payment = require('./Payment');
const Rider = require('./Rider');

module.exports = {
  User,
  Customer,
  Order,
  Delivery,
  Product: Gallon,
  StockMovement: Gallon,
  Route,
  Deposit,
  Payment,
  Rider,
};
