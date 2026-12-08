import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { deliveryService } from '../../api/deliveryService';
import { EmptyState, LoadingState, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

export function RiderDashboardPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    deliveryService
      .listDeliveries({ limit: 50 })
      .then((result) => {
        if (active) setDeliveries(result.deliveries || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load your delivery summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeDeliveries = deliveries.filter((d) =>
    ['Pending', 'Assigned', 'Out for delivery'].includes(d.status)
  );

  return (
    <div className="rider-dashboard-page">
      <div className="page-head">
        <div>
          <h1>Rider dashboard</h1>
          <p className="sub">Overview of your assigned water deliveries and route progress.</p>
        </div>
        <div className="actions">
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
            <span>Out for delivery</span>
            <b>
              {loading
                ? '…'
                : deliveries.filter((delivery) => delivery.status === 'Out for delivery').length}
            </b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Completed</span>
            <b>
              {loading
                ? '…'
                : deliveries.filter((delivery) => delivery.status === 'Delivered').length}
            </b>
          </div>
        </article>
      </section>

      <section className="card flush">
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
            description="No pending or active deliveries are assigned to your rider profile right now."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Delivery</th>
                  <th>Customer</th>
                  <th>Address</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {activeDeliveries.slice(0, 5).map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>#{d.deliveryNumber}</strong>
                      <br />
                      <small>Order #{d.orderNumber}</small>
                    </td>
                    <td>{d.customerName}</td>
                    <td>{d.customerAddress}</td>
                    <td>
                      <StatusTag status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
