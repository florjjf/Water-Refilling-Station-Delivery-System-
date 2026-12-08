import { useState, useEffect } from 'react';
import { deliveryService } from '../../api/deliveryService';
import { useToast } from '../../hooks/useToast';
import { EmptyState, LoadingState, StatusTag } from '../../components/common/UI';
import { QrVerifyModal } from '../../components/common/QrVerifyModal';
import { Icon } from '../../components/common/Icon';

export function RiderDeliveriesPage() {
  const { show } = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [qrModalOpen, setQrModalOpen] = useState(false);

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

  const visibleDeliveries = deliveries.filter(
    (d) => filter === 'all' || d.status === filter
  );

  return (
    <div className="rider-deliveries-page">
      <div className="page-head">
        <div>
          <h1>My deliveries</h1>
          <p className="sub">View assigned deliveries and update their delivery progress.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setQrModalOpen(true)}>
            <Icon name="qr-code" size={16} />
            <span>Verify Order QR</span>
          </button>
        </div>
      </div>

      <QrVerifyModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onVerified={(verifiedOrder) => {
          setDeliveries((current) =>
            current.map((d) =>
              String(d.orderNumber) === String(verifiedOrder.orderNumber)
                ? { ...d, status: 'Delivered', delivery_status: 'Delivered' }
                : d
            )
          );
        }}
      />

      <div className="toolbar">
        <div className="chips">
          {['all', 'Assigned', 'Out for delivery', 'Delivered'].map((status) => (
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
                  <th>Scheduled</th>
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
                      <td>
                        {delivery.scheduledTime
                          ? new Date(delivery.scheduledTime).toLocaleString()
                          : '—'}
                      </td>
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
                          <span style={{ color: 'var(--text-muted)' }}>Completed</span>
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
