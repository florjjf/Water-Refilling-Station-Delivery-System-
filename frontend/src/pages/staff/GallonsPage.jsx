import { useState, useEffect } from 'react';
import { gallonService } from '../../api/gallonService';
import { useToast } from '../../hooks/useToast';
import { formatPeso, GALLON_TYPES } from '../../config/constants';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

export function GallonsPage() {
  const { show } = useToast();
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [query, setQuery] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState(null); // 'adjust' | 'create' | 'edit'
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adjustment, setAdjustment] = useState('');
  const [adjustmentType, setAdjustmentType] = useState('add');
  const [productForm, setProductForm] = useState({
    gallon_type: 'Purified',
    price_per_gallon: '',
    stock_quantity: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      gallonService.listProducts({ limit: 50, search: query }),
      gallonService.getStockStats(),
    ])
      .then(([productResult, stockStats]) => {
        if (!active) return;
        setProducts(productResult.products || []);
        setStats(stockStats);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load inventory.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, lowStock, refreshKey]);

  const isLow = (product) => product.stock <= product.threshold;
  const visibleProducts = products.filter((product) => !lowStock || isLow(product));

  const closeModal = () => {
    setModalMode(null);
    setSelectedProduct(null);
    setError('');
  };

  const openAdjustment = (product) => {
    setSelectedProduct(product);
    setAdjustment('');
    setAdjustmentType('add');
    setModalMode('adjust');
    setError('');
  };

  const openCreate = () => {
    setSelectedProduct(null);
    setProductForm({ gallon_type: 'Purified', price_per_gallon: '30', stock_quantity: '50' });
    setModalMode('create');
    setError('');
  };

  const openEdit = (product) => {
    setSelectedProduct(product);
    setProductForm({
      gallon_type: product.name,
      price_per_gallon: String(product.price || ''),
      stock_quantity: String(product.stock ?? ''),
    });
    setModalMode('edit');
    setError('');
  };

  const saveAdjustment = async (e) => {
    e.preventDefault();
    const quantity = Number(adjustment);
    if (!selectedProduct || !Number.isInteger(quantity) || quantity <= 0) {
      setError('Enter a positive whole number of gallons.');
      return;
    }
    if (adjustmentType === 'remove' && quantity > selectedProduct.stock) {
      setError('The adjustment cannot remove more than the available stock.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await gallonService.adjustStock(selectedProduct.id, {
        quantity: adjustmentType === 'remove' ? -quantity : quantity,
        type: adjustmentType,
        notes: 'Manual stock adjustment',
      });
      show('Inventory stock updated.', 'success');
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update stock.');
    } finally {
      setSaving(false);
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    const price = Number(productForm.price_per_gallon);
    const stock = Number(productForm.stock_quantity);
    if (!productForm.gallon_type.trim() || Number.isNaN(price) || price < 0) {
      setError('Enter a valid product type and unit price.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      gallon_type: productForm.gallon_type.trim(),
      price_per_gallon: price,
      stock_quantity: Number.isNaN(stock) ? 0 : stock,
    };
    try {
      if (modalMode === 'create') {
        await gallonService.createProduct(payload);
        show('Product added to catalog.', 'success');
      } else if (selectedProduct) {
        await gallonService.updateProduct(selectedProduct.id, payload);
        show('Product details updated.', 'success');
      }
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="gallons-page">
      <div className="page-head">
        <div>
          <h1>Gallons &amp; stock</h1>
          <p className="sub">Manage water refill products, pricing, and container stock.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={openCreate}>
            <Icon name="plus" size={16} />
            <span>Add product</span>
          </button>
        </div>
      </div>

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Ready gallons</span>
            <b>{stats?.total_stock ?? '–'}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Low stock items</span>
            <b>{stats?.low_stock_count ?? products.filter(isLow).length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Products</span>
            <b>{stats?.total_products ?? products.length}</b>
          </div>
        </article>
      </section>

      <div className="toolbar">
        <div className="chips">
          <button
            type="button"
            className={`chip ${!lowStock ? 'on' : ''}`}
            onClick={() => setLowStock(false)}
          >
            All products
          </button>
          <button
            type="button"
            className={`chip ${lowStock ? 'on' : ''}`}
            onClick={() => setLowStock(true)}
          >
            Low stock only
          </button>
        </div>
        <div className="toolbar-right">
          <input
            className="plain"
            type="search"
            placeholder="Search product..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {error && !modalMode && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <section className="card flush">
        {loading ? (
          <LoadingState label="Loading gallon inventory..." />
        ) : !visibleProducts.length ? (
          <EmptyState
            icon="droplet"
            title="No gallon products found"
            description="Add a water refill product to start tracking inventory."
            action={
              <button type="button" className="btn" onClick={openCreate}>
                <Icon name="plus" size={16} />
                <span>Add product</span>
              </button>
            }
          />
        ) : (
          <div className="products-grid">
            {visibleProducts.map((p) => (
              <div key={p.id} className="product-card">
                <div className="product-top">
                  <h3>{p.name}</h3>
                  <StatusTag status={isLow(p) ? 'Low stock' : 'In stock'} />
                </div>
                <div className="product-meta">
                  <span>
                    {p.size} &bull; {p.code}
                  </span>
                  <div className="product-price">{formatPeso(p.price)}</div>
                </div>
                <div className="product-stock">
                  <span>{p.stock} filled gallons available</span>
                  <div className="meter">
                    <div
                      className={`bar ${isLow(p) ? 'low' : ''}`}
                      style={{ width: `${Math.min(100, (p.stock / 180) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    onClick={() => openAdjustment(p)}
                  >
                    Adjust stock
                  </button>
                  <button type="button" className="action-link" onClick={() => openEdit(p)}>
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={modalMode === 'adjust'}
        onClose={closeModal}
        title="Adjust gallon stock"
        subtitle={
          selectedProduct
            ? `${selectedProduct.name} • Current stock: ${selectedProduct.stock}`
            : ''
        }
      >
        <form onSubmit={saveAdjustment}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Adjustment type</label>
            <select value={adjustmentType} onChange={(e) => setAdjustmentType(e.target.value)}>
              <option value="add">Add filled gallons (+)</option>
              <option value="remove">Remove gallons (-)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Quantity</label>
            <input
              type="number"
              min="1"
              required
              placeholder="Enter quantity"
              value={adjustment}
              onChange={(e) => setAdjustment(e.target.value)}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Updating...' : 'Save stock'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'create' || modalMode === 'edit'}
        onClose={closeModal}
        title={modalMode === 'create' ? 'Add gallon product' : 'Edit gallon product'}
        subtitle="Configure water type, unit price, and initial stock."
      >
        <form onSubmit={saveProduct}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Gallon type</label>
            <select
              value={productForm.gallon_type}
              onChange={(e) => setProductForm({ ...productForm, gallon_type: e.target.value })}
            >
              {GALLON_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Price per gallon (PHP)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={productForm.price_per_gallon}
              onChange={(e) =>
                setProductForm({ ...productForm, price_per_gallon: e.target.value })
              }
            />
          </div>
          <div className="form-group">
            <label>Stock quantity</label>
            <input
              type="number"
              min="0"
              required
              value={productForm.stock_quantity}
              onChange={(e) => setProductForm({ ...productForm, stock_quantity: e.target.value })}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : modalMode === 'create' ? 'Create product' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
