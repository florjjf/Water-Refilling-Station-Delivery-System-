import { useState, useEffect } from 'react';
import { orderService } from '../../api/orderService';
import { formatPeso } from '../../config/constants';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { OrderQrCode } from '../../components/common/OrderQrCode';
import { Icon } from '../../components/common/Icon';

export function CitizenOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qrOrder, setQrOrder] = useState(null);

  useEffect(() => {
    let active = true;
    orderService
      .listOrders({ limit: 50 })
      .then((result) => {
        if (active) setOrders(result.orders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load your orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState label="Loading your orders..." />;

  return (
    <div className="citizen-orders-page">
      <div className="page-head">
        <div>
          <h1>My orders</h1>
          <p className="sub">View your order history, delivery status, and unique Order QR code.</p>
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
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>QR Code</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>#{o.orderNumber}</strong>
                    </td>
                    <td>{o.totalGallons}</td>
                    <td>{formatPeso(o.total)}</td>
                    <td>
                      <StatusTag status={o.status} />
                    </td>
                    <td>
                      {o.createdAt
                        ? new Date(o.createdAt).toLocaleDateString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '–'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="action-link"
                        onClick={() => setQrOrder(o)}
                      >
                        <Icon name="qr-code" size={14} /> Show QR
                      </button>
                    </td>
                  </tr>
                ))}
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
    </div>
  );
}
