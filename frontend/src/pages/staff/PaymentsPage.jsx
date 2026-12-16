import { useState, useEffect } from 'react';
import { paymentService } from '../../api/paymentService';
import { orderService } from '../../api/orderService';
import { useAuth } from '../../hooks/useAuth';
import { formatPeso } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { exportFormalPdf, exportTransactionReceiptPdf, formatPdfDateTime } from '../../utils/pdfExport';

export function PaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [allowCredit, setAllowCredit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      paymentService.listPayments({ limit: 50 }),
      orderService.listOrders({ limit: 50 }),
    ])
      .then(([paymentResult, orderResult]) => {
        if (!active) return;
        setPayments(paymentResult.payments || []);
        setOrders(orderResult.orders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load payment records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const balanceOf = (order) => Math.max(0, order.total - (order.amount_paid || 0));
  const statusOf = (order) => {
    const balance = balanceOf(order);
    if (balance <= 0) return 'Paid';
    return (order.amount_paid || 0) > 0 ? 'Partial' : 'Unpaid';
  };
  const tagClass = { Unpaid: 'amber', Partial: 'amber', Paid: 'green' };
  const openPay = (order) => {
    setSelectedOrder(order);
    setAmount(String(balanceOf(order)));
    setPaymentMethod('Cash');
    setAllowCredit(false);
    setError('');
    setPaymentOpen(true);
  };

  const visibleOrders = orders.filter((order) => {
    const matchesStatus = filter === 'all' || statusOf(order) === filter;
    const searchText = `${order.order_number || ''} ${order.customerName || ''}`.toLowerCase();
    return matchesStatus && (!query || searchText.includes(query.toLowerCase()));
  });

  const recordPayment = async () => {
    const value = Number(amount);
    const bal = selectedOrder ? balanceOf(selectedOrder) : 0;
    if (!selectedOrder || !Number.isFinite(value) || value <= 0) {
      setError('Enter a payment amount greater than zero.');
      return;
    }
    if (value < bal && !allowCredit) {
      setError('Partial/credit payment requires checking "Allow Partial / Credit Balance".');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const created = await paymentService.createPayment({
        order_id: selectedOrder.id,
        tendered_amount: value,
        payment_method: paymentMethod,
        allow_credit: allowCredit,
        payment_date: new Date().toISOString(),
      });
      const sukli = Number(created?.change_amount || Math.max(0, value - bal));
      setNotice(
        sukli > 0
          ? `Payment recorded (${paymentMethod}). Change (Sukli): ${formatPeso(sukli)}`
          : `Payment recorded (${paymentMethod}).`
      );
    } catch (requestError) {
      setError(requestError.message || 'Unable to record payment.');
      setSaving(false);
      return;
    }

    setPaymentOpen(false);
    try {
      const [paymentResult, orderResult] = await Promise.all([
        paymentService.listPayments({ limit: 50 }),
        orderService.listOrders({ limit: 50 }),
      ]);
      setPayments(paymentResult.payments || []);
      setOrders(orderResult.orders || []);
    } catch (requestError) {
      setError(`Payment was recorded, but the latest data could not be refreshed: ${requestError.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="payments-page">
      <div className="page-head">
        <div>
          <h1>Payments</h1>
          <p className="sub">Record payments and track outstanding balances.</p>
        </div>
        <div className="actions">
          <button
            className="btn-outline"
            disabled={!payments.length}
            onClick={() =>
              exportFormalPdf({
                filename: 'payments-report.pdf',
                title: 'Payments & Collections Report',
                period: `As of ${formatPdfDateTime()}`,
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                columns: ['Payment #', 'Order', 'Amount', 'Method', 'Date', 'Status'],
                rows: payments.map((payment) => [
                  String(payment.payment_id || payment.id),
                  `#${payment.order_id?.order_number || payment.order_id}`,
                  formatPeso(payment.amount),
                  payment.payment_method || 'Cash',
                  formatFullDateTime(payment.payment_date),
                  payment.status,
                ]),
                totals: [
                  { label: 'Total Payments Recorded', value: String(payments.length) },
                  {
                    label: 'Total Collected',
                    value: formatPeso(payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)),
                  },
                  {
                    label: 'Total Outstanding',
                    value: formatPeso(orders.reduce((sum, o) => sum + balanceOf(o), 0)),
                  },
                ],
              })
            }
          >
            Export PDF
          </button>
        </div>
      </div>

      {notice && <p className="form-success" role="status">{notice}</p>}
      {error && !paymentOpen && <p className="form-error" role="alert">{error}</p>}

      <section className="stats">
        <article className="card stat"><div><span>Collected</span><b>{formatPeso(payments.reduce((sum, payment) => sum + payment.amount, 0))}</b></div></article>
        <article className="card stat"><div><span>Fully paid orders</span><b>{orders.filter((order) => statusOf(order) === 'Paid').length}</b></div></article>
        <article className="card stat"><div><span>Outstanding</span><b>{formatPeso(orders.reduce((sum, order) => sum + balanceOf(order), 0))}</b></div></article>
      </section>

      <div className="toolbar">
        <div className="chips">
          {['all', 'Unpaid', 'Partial', 'Paid'].map((status) => (
            <button key={status} className={`chip ${filter === status ? 'on' : ''}`} onClick={() => setFilter(status)}>
              {status === 'all' ? 'All orders' : status}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <input className="plain" type="search" placeholder="Search order or customer" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      </div>

      <section className="card flush">
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && visibleOrders.map((order) => {
                const balance = balanceOf(order);
                const status = statusOf(order);
                return (
                  <tr key={order._id}>
                    <td>#{order.order_number}</td>
                    <td>{order.customerName || '–'}</td>
                    <td>{formatPeso(order.total)}</td>
                    <td>{formatPeso(order.amount_paid || 0)}</td>
                    <td>{formatPeso(balance)}</td>
                    <td><span className={`tag ${tagClass[status] || ''}`}>{status}</span></td>
                    <td>{balance > 0 ? (
                      <div className="row-actions">
                        <button className="action-link" onClick={() => openPay(order)}>Record payment</button>
                        <button
                          className="action-link"
                          onClick={() =>
                            exportFormalPdf({
                              filename: `receipt-${order.order_number}.pdf`,
                              title: `Official Receipt #${order.order_number}`,
                              period: formatFullDateTime(order.created_at),
                              preparedBy: user?.full_name || user?.email || 'Station Staff',
                              metaLines: [`Customer: ${order.customerName || 'Customer'}`],
                              columns: ['Order #', 'Total', 'Amount Paid', 'Balance', 'Status'],
                              rows: [
                                [
                                  `#${order.order_number}`,
                                  formatPeso(order.total),
                                  formatPeso(order.amount_paid || 0),
                                  formatPeso(balance),
                                  status,
                                ],
                              ],
                              totals: [
                                { label: 'Amount Paid', value: formatPeso(order.amount_paid || 0) },
                                { label: 'Remaining Balance', value: formatPeso(balance) },
                              ],
                            })
                          }
                        >
                          Receipt PDF
                        </button>
                      </div>
                    ) : (
                      <button
                        className="action-link"
                        onClick={() =>
                          exportFormalPdf({
                            filename: `receipt-${order.order_number}.pdf`,
                            title: `Official Receipt #${order.order_number}`,
                            period: formatFullDateTime(order.created_at),
                            preparedBy: user?.full_name || user?.email || 'Station Staff',
                            metaLines: [`Customer: ${order.customerName || 'Customer'}`],
                            columns: ['Order #', 'Total', 'Amount Paid', 'Balance', 'Status'],
                            rows: [
                              [
                                `#${order.order_number}`,
                                formatPeso(order.total),
                                formatPeso(order.amount_paid || 0),
                                formatPeso(0),
                                'Paid',
                              ],
                            ],
                            totals: [
                              { label: 'Total Paid', value: formatPeso(order.amount_paid || order.total) },
                              { label: 'Remaining Balance', value: formatPeso(0) },
                            ],
                          })
                        }
                      >
                        Receipt PDF
                      </button>
                    )}</td>
                  </tr>
                );
              })}
              {loading && <tr><td colSpan="7">Loading payments…</td></tr>}
              {!loading && !error && !visibleOrders.length && <tr><td colSpan="7">No matching orders found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {paymentOpen && selectedOrder && (
        <div className="modal-overlay" onClick={() => !saving && setPaymentOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="record-payment-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="record-payment-title">Record payment</h3>
            <p>#{selectedOrder.order_number} &bull; {selectedOrder.customerName || 'Customer'}</p>
            <p>Balance: <strong>{formatPeso(balanceOf(selectedOrder))}</strong></p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-group">
              <label htmlFor="payment-amount">Amount Tendered (₱)</label>
              <input
                id="payment-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              {Number(amount) > balanceOf(selectedOrder) && (
                <small style={{ color: 'var(--success)', display: 'block', marginTop: '4px' }}>
                  Change (Sukli): <strong>{formatPeso(Number(amount) - balanceOf(selectedOrder))}</strong>
                </small>
              )}
            </div>
            {Number(amount) > 0 && Number(amount) < balanceOf(selectedOrder) && (
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={allowCredit}
                    onChange={(e) => setAllowCredit(e.target.checked)}
                  />
                  <span>Allow Partial / Credit Balance (remaining {formatPeso(balanceOf(selectedOrder) - Number(amount))})</span>
                </label>
              </div>
            )}
            <div className="form-group">
              <label htmlFor="payment-method">Payment method</label>
              <select id="payment-method" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                <option value="Cash">Cash</option>
                <option value="QR Code">QR Code</option>
                <option value="GCash">GCash</option>
                <option value="Bank transfer">Bank transfer</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn-outline" disabled={saving} onClick={() => setPaymentOpen(false)}>Cancel</button>
              <button className="btn" disabled={saving || !amount} onClick={recordPayment}>
                {saving ? 'Saving…' : 'Record payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
