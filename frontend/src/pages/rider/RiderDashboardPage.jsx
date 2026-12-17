import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { deliveryService } from '../../api/deliveryService';
import { payrollService } from '../../api/payrollService';
import { formatPeso } from '../../config/constants';
import { EmptyState, LoadingState, StatusTag } from '../../components/common/UI';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { PosPaymentModal } from '../../components/common/PosPaymentModal';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Icon } from '../../components/common/Icon';

export function RiderDashboardPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [deliveries, setDeliveries] = useState([]);
  const [payroll, setPayroll] = useState(null);
  const [period, setPeriod] = useState('weekly');
  const [gpsActive, setGpsActive] = useState(false);
  const [myCoords, setMyCoords] = useState(null);
  const [posDelivery, setPosDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const watchRef = useRef(null);

  const loadData = (selectedPeriod = period) => {
    setLoading(true);
    Promise.all([
      deliveryService.listDeliveries({ limit: 50 }),
      payrollService.getMyPayroll(selectedPeriod).catch(() => null),
    ])
      .then(([delRes, payRes]) => {
        setDeliveries(delRes.deliveries || []);
        if (payRes) setPayroll(payRes);
      })
      .catch((requestError) => {
        setError(requestError.message || 'Unable to load your delivery summary.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData(period);
    return () => {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, [period]);

  const toggleLiveGps = () => {
    if (gpsActive) {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
      watchRef.current = null;
      setGpsActive(false);
      show('Live GPS sharing paused.', 'info');
      return;
    }

    if (!navigator.geolocation) {
      show('Geolocation is not supported on this browser.', 'error');
      return;
    }

    setGpsActive(true);
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setMyCoords({ current_lat: lat, current_lng: lng, location_updated_at: new Date().toISOString() });
        try {
          await payrollService.updateMyLocation(lat, lng);
        } catch {
          // Ignore transient network errors during background GPS ping
        }
      },
      (geoErr) => {
        show(`GPS error: ${geoErr.message}`, 'error');
        setGpsActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    show('Live GPS sharing started for active deliveries!', 'success');
  };

  const activeDeliveries = deliveries.filter((d) =>
    ['Pending', 'Assigned', 'Out for delivery'].includes(d.status)
  );

  return (
    <div className="rider-dashboard-page">
      <div className="page-head">
        <div>
          <h1>Rider dashboard</h1>
          <p className="sub">Manage assigned deliveries, live GPS sharing, starting cash float, and per-gallon earnings.</p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={gpsActive ? 'btn' : 'btn-outline'}
            onClick={toggleLiveGps}
          >
            {gpsActive ? 'Sharing Live GPS (Stop)' : 'Share Live GPS'}
          </button>
          <Link to="/rider/deliveries" className="btn">
            <Icon name="truck" size={16} />
            <span>Manage deliveries</span>
          </Link>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Assigned total</span>
            <b>{loading ? '…' : deliveries.length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Starting money (Cash float)</span>
            <b>{loading ? '…' : formatPeso(payroll?.shift?.starting_money ?? 0)}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Gallons delivered ({period})</span>
            <b>{loading ? '…' : payroll?.total_gallons ?? 0}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Earnings ({formatPeso(payroll?.rate_per_gallon ?? 5)}/gal)</span>
            <b>{loading ? '…' : formatPeso(payroll?.total_earnings ?? 0)}</b>
          </div>
        </article>
      </section>

      <section className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ margin: 0 }}>My Payroll &amp; Earnings Breakdown</h3>
            <small style={{ color: 'var(--text-muted)' }}>
              Period: {payroll?.period_start || '—'} to {payroll?.period_end || '—'} · Rate: {formatPeso(payroll?.rate_per_gallon ?? 5)} per gallon
            </small>
          </div>
          <div className="chips">
            <button type="button" className={`chip ${period === 'weekly' ? 'on' : ''}`} onClick={() => setPeriod('weekly')}>
              Weekly
            </button>
            <button type="button" className={`chip ${period === 'monthly' ? 'on' : ''}`} onClick={() => setPeriod('monthly')}>
              Monthly
            </button>
          </div>
        </div>
      </section>

      <LiveRouteMap
        rider={myCoords}
        deliveries={activeDeliveries}
        title="My Live GPS & Delivery Location Map"
      />

      <section className="card flush" style={{ marginTop: '1rem' }}>
        <div className="card-head">
          <div>
            <h3>Active queue</h3>
            <small>Pending and in-transit deliveries</small>
          </div>
          <Link to="/rider/deliveries" className="link">
            Open full list &rarr;
          </Link>
        </div>

        {loading ? (
          <LoadingState label="Loading your deliveries..." />
        ) : !activeDeliveries.length ? (
          <EmptyState
            icon="truck"
            title="All caught up!"
            description="No pending deliveries in your queue right now."
          />
        ) : (
          <div className="table-wrap">
            <table className="roomy">
              <thead>
                <tr>
                  <th>Delivery</th>
                  <th>Customer</th>
                  <th>Gallons</th>
                  <th>Status</th>
                  <th>POS / Pay</th>
                </tr>
              </thead>
              <tbody>
                {activeDeliveries.slice(0, 6).map((d) => (
                  <tr key={d.id}>
                    <td><strong>#{d.deliveryNumber}</strong></td>
                    <td>{d.customerName}</td>
                    <td>{d.totalGallons || d.orders?.quantity || 0}</td>
                    <td><StatusTag status={d.status} /></td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.82rem' }}
                        onClick={() => setPosDelivery(d)}
                      >
                        POS / Pay
                      </button>
                    </td>
                  </tr>
                ))}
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
        onCompleted={() => loadData(period)}
      />
    </div>
  );
}
