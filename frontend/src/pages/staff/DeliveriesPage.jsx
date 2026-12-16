import { useState, useEffect } from 'react';
import { deliveryService } from '../../api/deliveryService';
import { riderService } from '../../api/riderService';
import { useAuth } from '../../hooks/useAuth';
import { formatFullDateTime } from '../../utils/normalizers';
import { exportFormalPdf, formatPdfDateTime } from '../../utils/pdfExport';
import { StatusTag } from '../../components/common/UI';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { payrollService } from '../../api/payrollService';

const deliveryStatuses = ['Pending', 'Assigned', 'Out for delivery', 'Delivered', 'Cancelled'];

export function DeliveriesPage() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [riders, setRiders] = useState([]);
  const [liveLocations, setLiveLocations] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [form, setForm] = useState({ riderId: '', status: 'Pending' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      deliveryService.listDeliveries({ page: 1, limit: 50 }),
      riderService.listRiders({ limit: 50 }),
      payrollService.listLiveLocations().catch(() => []),
    ])
      .then(([deliveryResult, riderResult, locResult]) => {
        if (!active) return;
        setDeliveries(deliveryResult.deliveries || []);
        setRiders(riderResult.riders || []);
        setLiveLocations(Array.isArray(locResult) ? locResult : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load deliveries.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleDeliveries = [...deliveries]
    .sort((a, b) => new Date(b.scheduledTime || 0).getTime() - new Date(a.scheduledTime || 0).getTime())
    .filter((delivery) => {
      const matchesStatus = filter === 'all' || delivery.status === filter;
      const searchText = `${delivery.deliveryNumber} ${delivery.customerName} ${delivery.orderNumber}`.toLowerCase();
      return matchesStatus && (!query || searchText.includes(query.toLowerCase()));
    });

  const openDelivery = async (delivery) => {
    const riderId =
      delivery.rider_id && typeof delivery.rider_id === 'object'
        ? delivery.rider_id.rider_id || delivery.rider_id.id
        : delivery.rider_id;
    setSelectedDelivery(delivery);
    setForm({ riderId: riderId ? String(riderId) : '', status: delivery.status });
    setError('');
    // Keep rider Active/Inactive statuses fresh whenever assigning
    try {
      const latestRiders = await riderService.listRiders({ limit: 50 });
      setRiders(latestRiders.riders || []);
    } catch {}
  };

  const saveDelivery = async () => {
    if (!selectedDelivery) return;
    if (form.riderId) {
      const chosen = riders.find((r) => String(r.id) === String(form.riderId));
      if (chosen && !chosen.isActive) {
        setError(`Rider ${chosen.fullName} is Inactive. Please select an Active rider.`);
        return;
      }
    }
    setSaving(true);
    setError('');
    try {
      const updated = await deliveryService.updateDelivery(selectedDelivery.id, {
        rider_id: form.riderId || null,
        delivery_status: form.status,
      });
      const rider = riders.find((item) => String(item.id) === String(form.riderId));
      setDeliveries((current) =>
        current.map((delivery) =>
          delivery.id === selectedDelivery.id
            ? {
                ...delivery,
                ...updated,
                rider_id: rider || null,
                riderName: rider?.full_name || '',
                status: updated.status || form.status,
                delivery_status: updated.delivery_status || form.status,
              }
            : delivery
        )
      );
      setSelectedDelivery(null);
      setNotice('Delivery assignment updated.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update delivery.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="deliveries-page">
      <div className="page-head">
        <div>
          <h1>Deliveries</h1>
          <p className="sub">Assign active riders and track delivery status.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn-outline"
            disabled={!visibleDeliveries.length}
            onClick={() =>
              exportFormalPdf({
                filename: 'deliveries-report.pdf',
                title: 'Deliveries Dispatch Report',
                period: `As of ${formatPdfDateTime()}`,
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                columns: ['Delivery #', 'Order #', 'Customer', 'Rider', 'Date & Time', 'Status'],
                rows: visibleDeliveries.map((d) => [
                  `#${d.deliveryNumber}`,
                  `#${d.orderNumber}`,
                  d.customerName,
                  d.riderName || 'Not assigned',
                  formatFullDateTime(d.scheduledTime),
                  d.status,
                ]),
                totals: [
                  { label: 'Total Deliveries', value: String(visibleDeliveries.length) },
                  {
                    label: 'Delivered',
                    value: String(visibleDeliveries.filter((d) => d.status === 'Delivered').length),
                  },
                ],
              })
            }
          >
            Export PDF
          </button>
        </div>
      </div>

      {notice && (
        <p className="form-success" role="status">
          {notice}
        </p>
      )}
      {error && !selectedDelivery && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Total deliveries</span>
            <b>{deliveries.length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Pending</span>
            <b>{deliveries.filter((delivery) => delivery.status === 'Pending').length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Out for delivery</span>
            <b>{deliveries.filter((delivery) => delivery.status === 'Out for delivery').length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Delivered</span>
            <b>{deliveries.filter((delivery) => delivery.status === 'Delivered').length}</b>
          </div>
        </article>
      </section>

      <LiveRouteMap riders={liveLocations} deliveries={deliveries} title="All Active Riders & Delivery Locations Map" />

      <div className="toolbar">
        <div className="chips">
          {['all', 'Pending', 'Assigned', 'Out for delivery', 'Delivered'].map((status) => (
            <button
              key={status}
              className={`chip ${filter === status ? 'on' : ''}`}
              onClick={() => setFilter(status)}
            >
              {status === 'all' ? 'All deliveries' : status}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <input
            className="plain"
            type="search"
            placeholder="Search delivery or customer"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <section className="card flush">
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr>
                <th>Delivery / order</th>
                <th>Customer</th>
                <th>Rider</th>
                <th>Date &amp; time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                visibleDeliveries.map((delivery) => (
                  <tr key={delivery.id}>
                    <td>
                      <strong>#{delivery.deliveryNumber}</strong>
                      <br />
                      <small>Order #{delivery.orderNumber}</small>
                    </td>
                    <td>{delivery.customerName}</td>
                    <td>{delivery.riderName || 'Not assigned'}</td>
                    <td>{formatFullDateTime(delivery.scheduledTime)}</td>
                    <td>
                      <StatusTag status={delivery.status} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="action-link"
                        onClick={() => openDelivery(delivery)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              {loading && (
                <tr>
                  <td colSpan="6">Loading deliveries…</td>
                </tr>
              )}
              {!loading && !error && !visibleDeliveries.length && (
                <tr>
                  <td colSpan="6">No matching deliveries found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedDelivery && (
        <div className="modal-overlay" onClick={() => !saving && setSelectedDelivery(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delivery-manage-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="delivery-manage-title">Manage delivery #{selectedDelivery.deliveryNumber}</h3>
            <p>
              {selectedDelivery.customerName} &bull; {selectedDelivery.customerAddress}
            </p>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="form-group">
              <label htmlFor="delivery-rider">Assigned rider (Active riders only)</label>
              <select
                id="delivery-rider"
                value={form.riderId}
                onChange={(event) =>
                  setForm((current) => ({ ...current, riderId: event.target.value }))
                }
              >
                <option value="">Not assigned</option>
                {riders.map((rider) => (
                  <option
                    key={rider.id}
                    value={rider.id}
                    disabled={!rider.isActive}
                  >
                    {rider.fullName} — {rider.status}
                    {!rider.isActive ? ' (Unavailable)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="delivery-status">Delivery status</label>
              <select
                id="delivery-status"
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({ ...current, status: event.target.value }))
                }
              >
                {deliveryStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-outline"
                disabled={saving}
                onClick={() => setSelectedDelivery(null)}
              >
                Cancel
              </button>
              <button type="button" className="btn" disabled={saving} onClick={saveDelivery}>
                {saving ? 'Saving…' : 'Save assignment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
