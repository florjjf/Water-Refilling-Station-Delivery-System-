import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderService } from '../../api/orderService';
import { customerService } from '../../api/customerService';
import { gallonService } from '../../api/gallonService';
import { formatPeso } from '../../config/constants';
import { GALLON_TYPES } from '../../config/constants';

export function NewOrderPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([{ gallon_type: '', size: '5-gallon refill', unit_price: 0, quantity: 1 }]);
  const [customerId, setCustomerId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      customerService.listCustomers({ limit: 50 }),
      gallonService.listProducts({ limit: 50 }),
    ])
      .then(([customerResult, productResult]) => {
        if (!active) return;
        setCustomers(customerResult.customers || []);
        setProducts(productResult.products || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load customers and products.');
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => { active = false; };
  }, []);

  const addItem = () => {
    setItems([...items, { gallon_type: '', size: '5-gallon refill', unit_price: 0, quantity: 1 }]);
  };

  const removeItem = (index) => {
    if (items.length > 1) setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index, field, value) => {
    const newItems = items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item);
    if (field === 'gallon_type') {
      const product = products.find((candidate) => candidate.name.toLowerCase() === value.toLowerCase());
      if (product) {
        newItems[index] = { ...newItems[index], unit_price: product.price };
      }
    }
    setItems(newItems);
  };

  const productForItem = (item) => products.find((product) => product.name.toLowerCase() === item.gallon_type.toLowerCase());
  const gallonTypes = products.length ? [...new Set(products.map((product) => product.name))] : GALLON_TYPES;
  const subtotal = items.reduce((s, i) => s + (Number(i.unit_price) || 0) * (Number(i.quantity) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (items.some((item) => !item.gallon_type || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0 || !Number.isFinite(Number(item.unit_price)) || Number(item.unit_price) <= 0)) {
      setError('Choose a gallon type and enter a positive quantity and price for each item.');
      return;
    }
    const unavailableItem = items.find((item) => {
      const product = productForItem(item);
      return product && Number(item.quantity) > product.stock;
    });
    if (unavailableItem) {
      setError(`There is not enough stock for ${unavailableItem.gallon_type}.`);
      return;
    }
    setLoading(true);
    try {
      await orderService.createOrder({
        customer_id: customerId,
        items,
        notes,
      });
      navigate('/staff/orders');
    } catch (err) {
      setError(err.message || 'Failed to create order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="new-order-page">
      <div className="page-head">
        <div>
          <h1>New order</h1>
          <p className="sub">Create a new water refill order for a customer.</p>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <form onSubmit={handleSubmit} className="order-form">
        <div className="form-grid">
          <div className="form-group">
            <label>Customer</label>
            <select
              required
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">Select customer&hellip;</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <h3>Order items</h3>
        <div className="items-list">
          {items.map((item, index) => (
            <div key={index} className="item-row">
              <div className="item-cell">
                <label>Gallon type</label>
                <select
                  required
                  value={item.gallon_type}
                  onChange={(e) => updateItem(index, 'gallon_type', e.target.value)}
                >
                  <option value="">Select type&hellip;</option>
                  {gallonTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                {productForItem(item) && <small>{productForItem(item).stock} in stock</small>}
              </div>
              <div className="item-cell">
                <label>Size</label>
                <select
                  value={item.size}
                  onChange={(e) => updateItem(index, 'size', e.target.value)}
                >
                  <option value="5-gallon refill">5-gallon refill</option>
                  <option value="10-gallon refill">10-gallon refill</option>
                </select>
              </div>
              <div className="item-cell">
                <label>Unit price (&dash;)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={item.unit_price || ''}
                  onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                />
              </div>
              <div className="item-cell">
                <label>Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={item.quantity || ''}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                />
              </div>
              <button type="button" className="btn-remove" onClick={() => removeItem(index)}>&times;</button>
            </div>
          ))}
          <button type="button" className="btn-add" onClick={addItem}>+ Add item</button>
        </div>

        <div className="form-group">
          <label>Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Additional notes for this order&hellip;"
          />
        </div>

        <div className="total-row">
          <span>Order total</span>
          <b>{formatPeso(subtotal)}</b>
        </div>

        <div className="form-actions">
          <button type="button" className="btn-outline" onClick={() => navigate('/staff/orders')}>Cancel</button>
          <button type="submit" className="btn" disabled={loading || catalogLoading}>
            {catalogLoading ? 'Loading catalog…' : loading ? 'Saving...' : 'Save order'}
          </button>
        </div>
      </form>
    </div>
  );
}
