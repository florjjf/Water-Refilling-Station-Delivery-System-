import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { storeService } from '../../api/storeService';
import { orderService } from '../../api/orderService';
import { paymentService } from '../../api/paymentService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../contexts/CartContext';
import { useToast } from '../../hooks/useToast';
import { formatPeso } from '../../config/constants';
import { MALAYBALAY_BARANGAYS, getBarangayCoords } from '../../utils/malaybalayLocations';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

export function MarketplacePage() {
  const { user, logout } = useAuth();
  const { items, addToCart, updateQty, removeItem, clearCart, totalItems, totalAmount } = useCart();
  const { show } = useToast();

  const [stores, setStores] = useState([]);
  const [myStore, setMyStore] = useState(null);
  const [selectedBarangay, setSelectedBarangay] = useState(user?.barangay || 'Barangay 10 (Impalambong)');
  const [query, setQuery] = useState('');
  const [activeStore, setActiveStore] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [checkingOut, setCheckingOut] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const coords = getBarangayCoords(selectedBarangay);
    setLoading(true);
    Promise.all([
      storeService.listStores({ lat: coords.lat, lng: coords.lng }),
      storeService.getMyStore().catch(() => null),
    ])
      .then(([storeList, ownStore]) => {
        if (!active) return;
        setStores(Array.isArray(storeList) ? storeList : []);
        setMyStore(ownStore || null);
      })
      .catch(() => {
        if (active) setStores([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBarangay]);

  const filteredStores = stores.filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      String(s.name || '').toLowerCase().includes(q) ||
      String(s.barangay || '').toLowerCase().includes(q) ||
      String(s.address || '').toLowerCase().includes(q)
    );
  });

  const nearestTop = filteredStores.slice(0, 2);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!items.length) return;
    setCheckingOut(true);
    try {
      // Group cart items by store_id so each store gets its own order
      const byStore = items.reduce((acc, item) => {
        const sid = item.store_id || 'default';
        if (!acc[sid]) acc[sid] = [];
        acc[sid].push(item);
        return acc;
      }, {});

      for (const [storeId, storeItems] of Object.entries(byStore)) {
        const createdOrder = await orderService.createOrder({
          store_id: storeId.startsWith('store-') ? undefined : storeId,
          customer_id: user?.customer_id || undefined,
          items: storeItems.map((i) => ({
            gallon_type: i.gallon_type,
            quantity: i.quantity,
            unit_price: i.unit_price,
          })),
        });

        if (paymentMethod !== 'Cash' && createdOrder?.id) {
          const storeTotal = storeItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
          await paymentService.createPayment({
            order_id: createdOrder.id,
            tendered_amount: storeTotal,
            payment_method: paymentMethod,
          }).catch(() => {});
        }
      }

      clearCart();
      setCartOpen(false);
      show('Order placed! Track your delivery and receipt in My Orders.', 'success');
    } catch (err) {
      show(err?.message || 'Unable to complete checkout.', 'error');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', padding: '1.25rem 1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      <header
        className="card"
        style={{
          padding: '0.9rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <BrandLogo size={36} subtitle="Malaybalay Water Marketplace" />

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/citizen/orders" className="btn-outline">
            My Orders &amp; Receipts
          </Link>
          <Link to={myStore ? '/staff/dashboard' : '/open-store'} className="btn-outline">
            {myStore ? `View Store (${myStore.name})` : 'Open a Store'}
          </Link>
          <Link to="/role-select" className="btn-outline">
            Switch Role
          </Link>
          <button type="button" className="btn" onClick={() => setCartOpen(true)}>
            <Icon name="shopping-bag" size={16} />
            <span>Cart ({totalItems})</span>
          </button>
          <ThemeToggle />
          <button type="button" className="btn-outline" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      <section className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Order Water Refills Near You</h1>
            <p className="sub" style={{ margin: '0.25rem 0 0' }}>
              Closest stores to your Malaybalay City barangay are prioritized at the top.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.82rem' }}>
              Your Malaybalay Barangay
              <select
                className="plain"
                value={selectedBarangay}
                onChange={(e) => setSelectedBarangay(e.target.value)}
              >
                {MALAYBALAY_BARANGAYS.map((b) => (
                  <option key={b.name} value={b.name}>{b.name}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.82rem' }}>
              Search Stores
              <input
                className="plain"
                type="search"
                placeholder="Store name or barangay..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingState label="Finding nearest water refilling stores..." />
      ) : (
        <>
          {nearestTop.length > 0 && (
            <section style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginBottom: '0.65rem' }}>Suggested Nearest Stores (Priority)</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                {nearestTop.map((s) => (
                  <article key={`near-${s.store_id}`} className="card" style={{ padding: '1.1rem', border: '2px solid var(--primary, #0284c7)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <div>
                        <StatusTag status="Active" label={s.distance_km !== null ? `${s.distance_km} km away` : 'Nearest'} />
                        <h3 style={{ margin: '0.5rem 0 0.25rem' }}>{s.name}</h3>
                      </div>
                    </div>
                    <p style={{ margin: '0 0 0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{s.description}</p>
                    <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                      <strong>Location:</strong> {s.barangay}, Malaybalay City
                    </div>
                    <button type="button" className="btn" onClick={() => setActiveStore(s)}>
                      Browse Gallons &amp; Order
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 style={{ marginBottom: '0.65rem' }}>All Water Refilling Stores ({filteredStores.length})</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '1rem' }}>
              {filteredStores.map((s) => (
                <article key={s.store_id} className="card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '1.05rem' }}>{s.name}</strong>
                      {s.distance_km !== null && <small style={{ color: 'var(--text-muted)' }}>{s.distance_km} km</small>}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      {s.barangay} · {s.address}
                    </div>
                    <p style={{ fontSize: '0.88rem', margin: '0.5rem 0 0' }}>{s.description}</p>
                  </div>
                  <button type="button" className="btn-outline" onClick={() => setActiveStore(s)}>
                    View Products
                  </button>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Store Products Modal */}
      <Modal
        open={Boolean(activeStore)}
        onClose={() => setActiveStore(null)}
        title={activeStore?.name || ''}
        subtitle={activeStore ? `${activeStore.barangay}, Malaybalay City${activeStore.distance_km !== null ? ` · ${activeStore.distance_km} km away` : ''}` : ''}
      >
        {activeStore && (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {(activeStore.products || []).map((prod, idx) => (
              <div
                key={`${prod.gallon_type}-${idx}`}
                className="card"
                style={{ padding: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}
              >
                <div>
                  <strong>{prod.gallon_type} Water (5-Gallon)</strong>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    {formatPeso(prod.price)} · Stock: {prod.stock_quantity ?? 50}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    addToCart(activeStore, prod, 1);
                    show(`Added 1 ${prod.gallon_type} gallon from ${activeStore.name} to cart.`, 'success');
                  }}
                >
                  + Add to Cart
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Cart & Checkout Modal */}
      <Modal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`Your Cart (${totalItems} item${totalItems === 1 ? '' : 's'})`}
        subtitle="Review your gallon order and checkout."
      >
        {!items.length ? (
          <p style={{ color: 'var(--text-muted)' }}>Your cart is empty. Browse a store to add water gallons.</p>
        ) : (
          <form onSubmit={handleCheckout} style={{ display: 'grid', gap: '0.85rem' }}>
            {items.map((item) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  paddingBottom: '0.5rem',
                  borderBottom: '1px solid var(--border-color)',
                }}
              >
                <div>
                  <strong>{item.gallon_type}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {item.store_name} · {formatPeso(item.unit_price)} each
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <button type="button" className="btn-outline" onClick={() => updateQty(item.key, item.quantity - 1)}>-</button>
                  <strong>{item.quantity}</strong>
                  <button type="button" className="btn-outline" onClick={() => updateQty(item.key, item.quantity + 1)}>+</button>
                  <button type="button" className="action-link" onClick={() => removeItem(item.key)}>Remove</button>
                </div>
              </div>
            ))}

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem' }}>
              <strong>Total</strong>
              <strong>{formatPeso(totalAmount)}</strong>
            </div>

            <div className="form-group">
              <label>Payment Method</label>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="Cash">Cash on Delivery</option>
                <option value="QR Code">QR Code</option>
                <option value="GCash">GCash</option>
                <option value="Bank transfer">Bank transfer</option>
              </select>
            </div>

            <button type="submit" className="btn" disabled={checkingOut}>
              {checkingOut ? 'Placing Order...' : `Checkout (${formatPeso(totalAmount)})`}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
