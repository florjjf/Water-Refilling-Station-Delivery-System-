import { useState, useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { orderService } from '../../api/orderService';
import { useAuth } from '../../hooks/useAuth';
import { formatPeso } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { exportFormalPdf } from '../../utils/pdfExport';
import { OrderQrCode } from '../../components/common/OrderQrCode';

export function OrderDetailsPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const location = useLocation();
  const basePath = location.pathname.startsWith('/admin') ? '/admin' : '/staff';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    orderService.getOrder(id)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load this order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const cancelOrder = async () => {
    setSaving(true);
    setError('');
    try {
      const updated = await orderService.cancelOrder(id);
      setOrder((current) => ({ ...current, ...updated, status: 'Cancelled', order_status: 'Cancelled' }));
      setCancelOpen(false);
    } catch (requestError) {
      setError(requestError.message || 'Unable to cancel this order.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading order…</div>;
  if (!order) {
    return (
      <div className="order-details-page">
        <p className="form-error" role="alert">{error || 'Order not found.'}</p>
        <Link to={`${basePath}/orders`} className="btn-outline">Back to orders</Link>
      </div>
    );
  }

  const canCancel = !['Delivered', 'Completed', 'Cancelled'].includes(order.status);

  return (
    <div className="order-details-page">
      <div className="page-head">
        <div>
          <h1>Order #{order.order_number}</h1>
          <p className="sub">{order.customerName} &bull; {formatFullDateTime(order.created_at)}</p>
        </div>
        <div className="actions">
          <Link to={`${basePath}/orders`} className="btn-outline">Back to orders</Link>
          <button
            type="button"
            className="btn-outline"
            onClick={() =>
              exportFormalPdf({
                filename: `receipt-${order.order_number}.pdf`,
                title: `Official Order Receipt #${order.order_number}`,
                period: formatFullDateTime(order.created_at),
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                metaLines: [
                  `Customer: ${order.customerName}${order.customerPhone ? ` (${order.customerPhone})` : ''}`,
                  `Order Status: ${order.status}  |  Payment Status: ${order.paymentStatus}`,
                ],
                columns: ['Item', 'Size', 'Qty', 'Unit Price', 'Line Total'],
                rows:
                  order.items && order.items.length > 0
                    ? order.items.map((item) => [
                        item.gallon_type || item.name || 'Water Refill',
                        item.size || '5-Gallon',
                        String(item.quantity || 0),
                        formatPeso(item.unit_price || item.price || 0),
                        formatPeso(Number(item.quantity || 0) * Number(item.unit_price || item.price || 0)),
                      ])
                    : [
                        [
                          'Water Refill Order',
                          '5-Gallon',
                          String(order.totalGallons || 0),
                          order.totalGallons ? formatPeso(order.total / order.totalGallons) : formatPeso(order.total),
                          formatPeso(order.total),
                        ],
                      ],
                totals: [
                  { label: 'Order Total', value: formatPeso(order.total) },
                  { label: 'Amount Paid', value: formatPeso(order.amountPaid) },
                  { label: 'Remaining Balance', value: formatPeso(order.balance) },
                ],
              })
            }
          >
            Receipt PDF
          </button>
          {canCancel && <button className="btn-outline" onClick={() => setCancelOpen(true)}>Cancel order</button>}
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="stats">
        <article className="card stat"><div><span>Status</span><b>{order.status}</b></div></article>
        <article className="card stat"><div><span>Gallons</span><b>{order.totalGallons}</b></div></article>
        <article className="card stat"><div><span>Total</span><b>{formatPeso(order.total)}</b></div></article>
        <article className="card stat"><div><span>Balance</span><b>{formatPeso(order.balance)}</b></div></article>
      </section>
      <section className="card flush">
        <div className="card-head"><h3>Order items</h3></div>
        <div className="table-wrap">
          <table className="roomy">
            <thead><tr><th>Item</th><th>Size</th><th>Quantity</th><th>Unit price</th><th>Total</th></tr></thead>
            <tbody>
              {(order.items || []).map((item, index) => (
                <tr key={`${item.gallon_type || item.name || 'item'}-${index}`}>
                  <td>{item.gallon_type || item.name || 'Water gallon'}</td>
                  <td>{item.size || '—'}</td>
                  <td>{Number(item.quantity || 0)}</td>
                  <td>{formatPeso(item.unit_price || item.price || 0)}</td>
                  <td>{formatPeso(Number(item.quantity || 0) * Number(item.unit_price || item.price || 0))}</td>
                </tr>
              ))}
              {!order.items?.length && <tr><td colSpan="5">Item details are not available for this order.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {order.notes && <section className="card card-pad"><h3>Notes</h3><p>{order.notes}</p></section>}

      <section className="card">
        <div className="card-head">
          <div>
            <h3>Order QR Verification</h3>
            <small>Unique QR code for delivery verification</small>
          </div>
        </div>
        <div className="card-pad">
          <OrderQrCode
            qrToken={order.qrToken}
            orderNumber={order.orderNumber}
            qrVerifiedAt={order.qrVerifiedAt}
          />
        </div>
      </section>

      {cancelOpen && (
        <div className="modal-overlay" onClick={() => !saving && setCancelOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="cancel-order-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="cancel-order-title">Cancel order #{order.order_number}?</h3>
            <p>This action will mark the order as cancelled.</p>
            <div className="modal-actions">
              <button className="btn-outline" disabled={saving} onClick={() => setCancelOpen(false)}>Keep order</button>
              <button className="btn" disabled={saving} onClick={cancelOrder}>{saving ? 'Cancelling…' : 'Confirm cancellation'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
