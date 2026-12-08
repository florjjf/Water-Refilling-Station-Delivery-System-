import { useState, useEffect } from 'react';
import { reportService } from '../../api/reportService';
import { formatPeso } from '../../config/constants';
import { exportToCsv } from '../../utils/normalizers';

function getStartDate(endDate, days) {
  const start = new Date(`${endDate}T00:00:00`);
  start.setDate(start.getDate() - (days - 1));
  const month = String(start.getMonth() + 1).padStart(2, '0');
  const day = String(start.getDate()).padStart(2, '0');
  return `${start.getFullYear()}-${month}-${day}`;
}

export function ReportsPage() {
  const [days, setDays] = useState(7);
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [orders, setOrders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    if (!endDate) {
      setError('Select an end date for the report.');
      setLoading(false);
      return () => { active = false; };
    }
    const start = getStartDate(endDate, days);
    const end = `${endDate}T23:59:59.999`;
    Promise.all([
      reportService.getOrdersByDateRange(`${start}T00:00:00`, end),
      reportService.getDeliveriesByDateRange(`${start}T00:00:00`, end),
      reportService.getPaymentsByDateRange(`${start}T00:00:00`, end),
    ])
      .then(([orderRows, deliveryRows, paymentRows]) => {
        if (!active) return;
        setOrders(orderRows || []);
        setDeliveries(deliveryRows || []);
        setPayments(paymentRows || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load report data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [days, endDate]);

  const collected = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const outstanding = orders.reduce((sum, order) => sum + order.balance, 0);

  return (
    <div className="reports-page">
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p className="sub">Order volume, collections, and delivery performance for the selected period.</p>
        </div>
        <div className="actions">
          <button
            className="btn-outline"
            disabled={!orders.length}
            onClick={() => exportToCsv('orders-report.csv', ['Order', 'Customer', 'Total', 'Paid', 'Balance', 'Status', 'Date'], orders.map((order) => [
              order.order_number,
              order.customerName,
              order.total,
              order.amount_paid,
              order.balance,
              order.status,
              order.created_at,
            ]))}
          >
            Export orders
          </button>
          <button
            className="btn-outline"
            disabled={!payments.length}
            onClick={() => exportToCsv('payments-report.csv', ['Payment', 'Order', 'Amount', 'Method', 'Date'], payments.map((payment) => [
              payment.payment_id || payment.id,
              payment.order_id?.order_number || payment.order_id,
              payment.amount,
              payment.payment_method,
              payment.payment_date,
            ]))}
          >
            Export payments
          </button>
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="controls">
        <div className="control-group">
          <label htmlFor="report-days">Period</label>
          <select id="report-days" value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </div>
        <div className="control-group">
          <label htmlFor="report-end-date">End date</label>
          <input id="report-end-date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </div>
      </div>

      <section className="stats">
        <article className="card stat"><div><span>Orders</span><b>{loading ? '…' : orders.length}</b></div></article>
        <article className="card stat"><div><span>Collected</span><b>{loading ? '…' : formatPeso(collected)}</b></div></article>
        <article className="card stat"><div><span>Outstanding</span><b>{loading ? '…' : formatPeso(outstanding)}</b></div></article>
        <article className="card stat"><div><span>Deliveries</span><b>{loading ? '…' : deliveries.length}</b></div></article>
      </section>

      <section className="card">
        <div className="card-head"><h3>Summary</h3></div>
        <div className="report-summary">
          <p>Orders: <strong>{orders.length}</strong></p>
          <p>Delivered orders: <strong>{orders.filter((order) => order.status === 'Delivered').length}</strong></p>
          <p>Pending orders: <strong>{orders.filter((order) => order.status === 'Pending').length}</strong></p>
          <p>Deliveries completed: <strong>{deliveries.filter((delivery) => delivery.status === 'Delivered').length}</strong></p>
          <p>Payments recorded: <strong>{payments.length}</strong></p>
        </div>
      </section>
    </div>
  );
}
