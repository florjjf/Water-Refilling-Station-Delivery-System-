import { useState, useEffect } from 'react';
import { orderService } from '../../api/orderService';
import { paymentService } from '../../api/paymentService';
import { formatPeso } from '../../config/constants';
import { formatFullDateTime } from '../../utils/normalizers';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { OrderQrCode } from '../../components/common/OrderQrCode';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { exportTransactionReceiptPdf } from '../../utils/pdfExport';
import { useToast } from '../../hooks/useToast';
import { Icon } from '../../components/common/Icon';

export function CitizenOrdersPage() {
  const { show } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qrOrder, setQrOrder] = useState(null);
  const [mapOrder, setMapOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [payOrder, setPayOrder] = useState(null);
  const [payMethod, setPayMethod] = useState('GCash');
  const [payAmount, setPayAmount] = useState('');
  const [paying, setPaying] = useState(false);

  const loadOrders = () => {
    setLoading(true);
    return orderService
      .listOrders({ limit: 50 })
      .then((result) => {
        setOrders(result.orders || []);
      })
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load your orders.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const getDeliveryAndRider = (order) => {
    const del = Array.isArray(order.deliveries) ? order.deliveries[0] : order.deliveries;
    const rider = del?.riders || null;
    return { delivery: del, rider };
  };

  const openPayModal = (order) => {
    setPayOrder(order);
    setPayMethod('GCash');
    setPayAmount(String(Math.max(0, Number(order.balance || 0))));
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payOrder) return;
    setPaying(true);
    try {
      await paymentService.createPayment({
        order_id: payOrder.id,
        tendered_amount: Number(payAmount),
        payment_method: payMethod,
      });
      show(`Payment via ${payMethod} recorded!`, 'success');
      setPayOrder(null);
      await loadOrders();
    } catch (err) {
      show(err?.message || 'Unable to process payment.', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleDownloadReceipt = async (order, payment = null) => {
    const itemDesc = order.items?.map((i) => i.gallon_type).join(', ') || 'Purified Water (5-Gallon)';
    await exportTransactionReceiptPdf({
      receiptNumber: payment?.receipt_number || `RCP-${order.orderNumber}`,
      orderNumber: order.orderNumber,
      date: payment?.payment_date || order.createdAt,
      customerName: order.customerName,
      customerAddress: order.customerAddress,
      gallonType: itemDesc,
      quantity: order.totalGallons,
      totalAmount: order.total,
      amountPaid: payment?.amount_paid ?? order.amountPaid,
      tenderedAmount: payment?.tendered_amount ?? order.amountPaid,
      changeAmount: payment?.change_amount ?? 0,
      paymentMethod: payment?.payment_method || 'Cash',
      paymentStatus: order.paymentStatus,
      preparedBy: 'AguaVita System',
    });
  };

  if (loading) return <LoadingState label="Loading your orders..." />;

  return (
    <div className="citizen-orders-page">
      <div className="page-head">
        <div>
          <h1>My orders</h1>
          <p className="sub">Track your delivery, live rider GPS, receipts, and payments.</p>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <section className="card flush">
        {!orders.length ? (
          <EmptyState
            icon="shopping-bag"
            title="No orders yet"
            description="No orders are linked to your customer profile yet."
          />
        ) : (
          <div className="table-wrap">
            <table className="roomy">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Gallons</th>
                  <th>Total / Balance</th>
                  <th>Assigned Rider</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[...orders]
                  .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                  .map((o) => {
                    const { rider } = getDeliveryAndRider(o);
                    const isPaid = o.paymentStatus === 'Paid' || o.balance <= 0;
                    return (
                      <tr key={o.id}>
                        <td>
                          <strong>#{o.orderNumber}</strong>
                        </td>
                        <td>{o.totalGallons}</td>
                        <td>
                          <div>{formatPeso(o.total)}</div>
                          {o.balance > 0 && (
                            <small style={{ color: 'var(--danger)' }}>Bal: {formatPeso(o.balance)}</small>
                          )}
                        </td>
                        <td>
                          {rider ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                              <strong>{rider.name}</strong>
                              <StatusTag status={rider.is_active === false ? 'Inactive' : 'Active'} />
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                          )}
                        </td>
                        <td>
                          <StatusTag status={o.status} />
                        </td>
                        <td>{formatFullDateTime(o.createdAt)}</td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                            <button type="button" className="action-link" onClick={() => setQrOrder(o)}>
                              <Icon name="qr-code" size={14} /> QR
                            </button>
                            <button type="button" className="action-link" onClick={() => setMapOrder(o)}>
                              Map
                            </button>
                            <button type="button" className="action-link" onClick={() => setReceiptOrder(o)}>
                              Receipt
                            </button>
                            {!isPaid && (
                              <button type="button" className="action-link" onClick={() => openPayModal(o)}>
                                Pay
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(qrOrder)}
        onClose={() => setQrOrder(null)}
        title={`Order #${qrOrder?.orderNumber || ''} QR`}
        subtitle="Present this QR code to the delivery rider for verification."
      >
        {qrOrder && (
          <OrderQrCode
            qrToken={qrOrder.qrToken}
            orderNumber={qrOrder.orderNumber}
            qrVerifiedAt={qrOrder.qrVerifiedAt}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(mapOrder)}
        onClose={() => setMapOrder(null)}
        title={`Order #${mapOrder?.orderNumber || ''} — Live Rider GPS`}
        subtitle="Real-time rider location and delivery route."
      >
        {mapOrder && (() => {
          const { rider, delivery } = getDeliveryAndRider(mapOrder);
          return (
            <div>
              <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <strong>Rider:</strong> {rider?.name || 'Not assigned yet'}
                {rider && <StatusTag status={rider.is_active === false ? 'Inactive' : 'Active'} />}
                <span>·</span>
                <strong>Delivery Status:</strong> {delivery?.delivery_status || mapOrder.status}
              </div>
              <LiveRouteMap
                rider={rider}
                destination={{
                  lat: mapOrder.delivery_lat,
                  lng: mapOrder.delivery_lng,
                  label: `Order #${mapOrder.orderNumber}`,
                  address: mapOrder.customerAddress,
                  status: delivery?.delivery_status || mapOrder.status,
                }}
                title="Order & Rider Route Map"
              />
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        title={`Official Receipt — #${receiptOrder?.orderNumber || ''}`}
        subtitle="View or download your transaction receipt."
      >
        {receiptOrder && (() => {
          const latestPay = Array.isArray(receiptOrder.payments) && receiptOrder.payments.length > 0
            ? receiptOrder.payments[receiptOrder.payments.length - 1]
            : null;
          return (
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              <div><strong>Receipt #:</strong> {latestPay?.receipt_number || `RCP-${receiptOrder.orderNumber}`}</div>
              <div><strong>Date:</strong> {formatFullDateTime(latestPay?.payment_date || receiptOrder.createdAt)}</div>
              <div><strong>Customer:</strong> {receiptOrder.customerName}</div>
              <div><strong>Gallons / Qty:</strong> {receiptOrder.totalGallons} gallon(s)</div>
              <div><strong>Order Total:</strong> {formatPeso(receiptOrder.total)}</div>
              <div><strong>Payment Method:</strong> {latestPay?.payment_method || 'Cash'}</div>
              <div><strong>Amount Paid:</strong> {formatPeso(latestPay?.amount_paid ?? receiptOrder.amountPaid)}</div>
              <div><strong>Change Given (Sukli):</strong> {formatPeso(latestPay?.change_amount ?? 0)}</div>
              <div><strong>Remaining Balance:</strong> {formatPeso(receiptOrder.balance)}</div>
              <div style={{ marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleDownloadReceipt(receiptOrder, latestPay)}
                >
                  Download PDF Receipt
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal
        open={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        title={`Pay Order #${payOrder?.orderNumber || ''}`}
        subtitle="Pay securely via QR Code, GCash, or Bank Transfer."
      >
        {payOrder && (
          <form onSubmit={handlePaySubmit} className="form" style={{ display: 'grid', gap: '0.85rem' }}>
            <div>
              <strong>Balance Due:</strong> {formatPeso(payOrder.balance)}
            </div>
            <label>
              Payment Method
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                <option value="QR Code">QR Code (QRPh / Station QR)</option>
                <option value="GCash">GCash</option>
                <option value="Bank transfer">Bank transfer</option>
              </select>
            </label>
            <label>
              Amount Paid (PHP)
              <input
                type="number"
                step="0.01"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                required
              />
            </label>
            {Number(payAmount) > Number(payOrder.balance) && (
              <div style={{ fontSize: '0.9rem', color: 'var(--success)' }}>
                Change (Sukli): <strong>{formatPeso(Number(payAmount) - Number(payOrder.balance))}</strong>
              </div>
            )}
            <button type="submit" className="btn" disabled={paying}>
              {paying ? 'Recording payment...' : `Confirm ${payMethod} Payment`}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
