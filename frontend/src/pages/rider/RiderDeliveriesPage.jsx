import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { deliveryService } from '../../api/deliveryService';
import { useToast } from '../../hooks/useToast';
import { formatFullDateTime } from '../../utils/normalizers';
import { EmptyState, LoadingState, StatusTag } from '../../components/common/UI';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { Icon } from '../../components/common/Icon';

export function RiderDeliveriesPage() {
  const { show } = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    deliveryService
      .listDeliveries({ limit: 50 })
      .then((result) => {
        if (active) setDeliveries(result.deliveries || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load your deliveries.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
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
    .sort((a, b) => new Date(b.scheduledTime || 0).getTime() - new Date(a.scheduledTime || 0).getTime())
    .filter((d) => filter === 'all' || d.status === filter);

  return (
    <div className="rider-deliveries-page">
      <div className="page-head">
        <div>
          <h1>My deliveries</h1>
          <p className="sub">View assigned deliveries and scan order QR codes on arrival.</p>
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
                        {canUpdate ? (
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
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>{delivery.status}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
