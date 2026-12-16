import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '../../api/orderService';
import { gallonService } from '../../api/gallonService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatPeso, GALLON_TYPES } from '../../config/constants';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { LiveRouteMap } from '../../components/common/LiveRouteMap';
import { Icon } from '../../components/common/Icon';

export function CitizenDashboardPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState({
    gallon_type: 'Purified',
    quantity: '2',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      orderService.listOrders({ limit: 50 }),
      gallonService.listProducts({ limit: 20 }).catch(() => ({ products: [] })),
    ])
      .then(([orderResult, productResult]) => {
        if (!active) return;
        setOrders(orderResult.orders || []);
        setTotalOrders(orderResult.pagination?.total || (orderResult.orders || []).length);
        setProducts(productResult.products || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load your account summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const outstanding = orders.reduce((sum, order) => sum + order.balance, 0);
  const activeOrders = orders.filter(
    (order) => !['Delivered', 'Cancelled'].includes(order.status)
  ).length;

  const selectedProduct = products.find((p) => p.name === orderForm.gallon_type);
  const unitPrice = selectedProduct?.price || 30;
  const orderTotal = (Number(orderForm.quantity) || 0) * unitPrice;

  const placeOrder = async (e) => {
    e.preventDefault();
    const qty = Number(orderForm.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setError('Please enter a valid gallon quantity.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await orderService.createOrder({
        customer_id: user?.customer_id,
        quantity: qty,
        total_amount: orderTotal,
        order_status: 'Pending',
        notes: orderForm.notes.trim() || `${orderForm.gallon_type} refill`,
      });
      show('Refill order placed! Station staff will dispatch it shortly.', 'success');
      setOrderModalOpen(false);
      setOrderForm({ gallon_type: 'Purified', quantity: '2', notes: '' });
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to place order.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="citizen-dashboard-page">
      <div className="page-head">
        <div>
          <h1>Welcome, {user?.full_name || 'Customer'}</h1>
          <p className="sub">Request water refills, track deliveries, and view your balance.</p>
        </div>
        <div className="actions">
          <Link to="/citizen/orders" className="btn-outline">
            View all orders
          </Link>
          {user?.customer_id && (
            <button type="button" className="btn" onClick={() => setOrderModalOpen(true)}>
              <Icon name="plus" size={16} />
              <span>Request refill</span>
            </button>
          )}
        </div>
      </div>

      {error && !orderModalOpen && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!user?.customer_id && !error && !loading && (
        <p className="form-error" role="alert">
          Your login is not linked to a customer profile yet. Please contact station staff to link
          your account.
        </p>
      )}

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Your orders</span>
            <b>{loading ? '…' : totalOrders}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Active deliveries</span>
            <b>{loading ? '…' : activeOrders}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Outstanding balance</span>
            <b>{loading ? '…' : formatPeso(outstanding)}</b>
          </div>
        </article>
      </section>

      {(() => {
        const latestActive = orders.find((o) => !['Delivered', 'Cancelled'].includes(o.status)) || orders[0];
        if (!latestActive) return null;
        const del = Array.isArray(latestActive.deliveries) ? latestActive.deliveries[0] : latestActive.deliveries;
        const rider = del?.riders || null;
        return (
          <LiveRouteMap
            rider={rider}
            destination={{
              lat: latestActive.delivery_lat,
              lng: latestActive.delivery_lng,
              label: `Order #${latestActive.orderNumber}`,
              address: latestActive.customerAddress || user?.address,
              status: del?.delivery_status || latestActive.status,
            }}
            title={`Live Order Tracking & Arrival ETA (#${latestActive.orderNumber})`}
          />
        );
      })()}

      <section className="card flush">
        <div className="card-head">
          <div>
            <h3>Recent orders</h3>
            <small>Your latest water refill requests</small>
          </div>
          <Link to="/citizen/orders" className="link">
            View history &rarr;
          </Link>
        </div>
        {loading ? (
          <LoadingState label="Loading your orders..." />
        ) : !orders.length ? (
          <EmptyState
            icon="shopping-bag"
            title="No orders yet"
            description="Place a water refill request to get started."
            action={
              user?.customer_id && (
                <button type="button" className="btn" onClick={() => setOrderModalOpen(true)}>
                  <Icon name="plus" size={16} />
                  <span>Request refill</span>
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Gallons</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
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
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        title="Request water refill"
        subtitle="Submit a new delivery order to AguaVita Station."
      >
        <form onSubmit={placeOrder}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Water type</label>
            <select
              value={orderForm.gallon_type}
              onChange={(e) => setOrderForm({ ...orderForm, gallon_type: e.target.value })}
            >
              {(products.length ? products.map((p) => p.name) : GALLON_TYPES).map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Number of gallons</label>
            <input
              type="number"
              min="1"
              required
              value={orderForm.quantity}
              onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Delivery instructions (optional)</label>
            <textarea
              rows={2}
              placeholder="e.g. Leave at front gate"
              value={orderForm.notes}
              onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
            />
          </div>
          <div className="total-row">
            <span>Estimated total ({formatPeso(unitPrice)} / gal)</span>
            <b>{formatPeso(orderTotal)}</b>
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="btn-outline"
              onClick={() => setOrderModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Submitting...' : 'Place order'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
