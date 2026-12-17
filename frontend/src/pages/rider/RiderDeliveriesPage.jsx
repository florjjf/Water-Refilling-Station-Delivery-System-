import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { deliveryService } from '../../api/deliveryService';
import { useToast } from '../../hooks/useToast';
import { formatFullDateTime } from '../../utils/normalizers';
import { EmptyState, LoadingState, StatusTag } from '../../components/common/UI';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { PosPaymentModal } from '../../components/common/PosPaymentModal';
import { useAuth } from '../../hooks/useAuth';
import { Icon } from '../../components/common/Icon';

export function RiderDeliveriesPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [posDelivery, setPosDelivery] = useState(null);
  const [error, setError] = useState('');

  const loadDeliveries = () => {
    setLoading(true);
    deliveryService
      .listDeliveries({ limit: 50 })
      .then((result) => {
        setDeliveries(result.deliveries || []);
      })
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load your deliveries.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDeliveries();
  }, []);

  const updateStatus = async (delivery, status) => {
    setSavingId(delivery.id);
    setError('');
    try {
      const updated = await deliveryService.updateStatus(delivery.id, status);
      setDeliveries((current) =>
        current.map((item) =>
          item.id === delivery.id
            ? { ...updated, ...item, status, delivery_status: status }
            : item
        )
      );
      show(`Delivery #${delivery.deliveryNumber} marked ${status.toLowerCase()}.`, 'success');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update delivery status.');
    } finally {
      setSavingId(null);
    }
  };

  const visibleDeliveries = [...deliveries]
    .sort((a, b) => {
      const ta = new Date(a.updated_at || a.scheduledTime || a.created_at || 0).getTime();
      const tb = new Date(b.updated_at || b.scheduledTime || b.created_at || 0).getTime();
      return tb - ta;
    })
    .filter((d) => filter === 'all' || d.status === filter);

  return (
    <div className="rider-deliveries-page">
      <div className="page-head">
        <div>
          <h1>Assigned Orders</h1>
          <p className="sub">Most recently assigned orders appear at the top. Start delivery, process POS payments, or scan QR.</p>
        </div>
        <div className="actions">
          <Link to="/rider/scan" className="btn">
            <Icon name="qr-code" size={16} />
            <span>Scan Order QR</span>
          </Link>
        </div>
      </div>

      <div className="toolbar">
        <div className="chips">
          {['all', 'Assigned', 'Out for delivery', 'Delivered', 'Cancelled'].map((status) => (
            <button
              key={status}
              type="button"
              className={`chip ${filter === status ? 'on' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status === 'all' ? 'All deliveries' : status}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <LiveRouteMap
        deliveries={visibleDeliveries}
        title="Delivery Locations & Route Map"
      />

      <section className="card flush">
        {loading ? (
          <LoadingState label="Loading your deliveries..." />
        ) : !visibleDeliveries.length ? (
          <EmptyState
            icon="truck"
            title="No deliveries found"
            description="No deliveries match the selected filter."
          />
        ) : (
          <div className="table-wrap">
            <table className="roomy">
              <thead>
                <tr>
                  <th>Delivery</th>
                  <th>Customer</th>
                  <th>Address</th>
                  <th>Date &amp; time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleDeliveries.map((delivery) => {
                  const nextStatus =
                    delivery.status === 'Out for delivery' ? 'Delivered' : 'Out for delivery';
                  const canUpdate = ['Pending', 'Assigned', 'Out for delivery'].includes(
                    delivery.status
                  );
                  return (
                    <tr key={delivery.id}>
                      <td>
                        <strong>#{delivery.deliveryNumber}</strong>
                        <br />
                        <small>Order #{delivery.orderNumber}</small>
                      </td>
                      <td>{delivery.customerName}</td>
                      <td>{delivery.customerAddress}</td>
                      <td>{formatFullDateTime(delivery.scheduledTime)}</td>
                      <td>
                        <StatusTag status={delivery.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                          {canUpdate && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              disabled={savingId === delivery.id}
                              onClick={() => updateStatus(delivery, nextStatus)}
                            >
                              {savingId === delivery.id
                                ? 'Saving...'
                                : nextStatus === 'Delivered'
                                ? 'Mark delivered'
                                : 'Start delivery'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                            onClick={() => setPosDelivery(delivery)}
                          >
                            POS / Pay
                          </button>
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

      <PosPaymentModal
        open={Boolean(posDelivery)}
        onClose={() => setPosDelivery(null)}
        isRider
        delivery={posDelivery}
        preparedBy={user?.full_name || user?.email || 'Delivery Rider'}
        order={
          posDelivery
            ? {
                id: posDelivery.order_id?.order_id || posDelivery.order_id?.id || posDelivery.order_id,
                orderNumber: posDelivery.orderNumber,
                customerName: posDelivery.customerName,
                customerAddress: posDelivery.customerAddress,
                totalGallons: posDelivery.totalGallons || posDelivery.orders?.quantity || 1,
                total: Number(posDelivery.orders?.total_amount ?? posDelivery.order_id?.total_amount ?? 0),
                balance: Math.max(
                  0,
                  Number(posDelivery.orders?.total_amount ?? posDelivery.order_id?.total_amount ?? 0) -
                    Number(posDelivery.orders?.amount_paid ?? posDelivery.order_id?.amount_paid ?? 0)
                ),
              }
            : null
        }
        onCompleted={() => loadDeliveries()}
      />
    </div>
  );
}
