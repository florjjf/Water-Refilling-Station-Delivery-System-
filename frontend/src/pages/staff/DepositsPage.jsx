import { useState, useEffect } from 'react';
import { depositService } from '../../api/depositService';
import { customerService } from '../../api/customerService';
import { useToast } from '../../hooks/useToast';
import { DEFAULT_DEPOSIT_RATE, formatPeso } from '../../config/constants';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

export function DepositsPage() {
  const { show } = useToast();
  const [deposits, setDeposits] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState(null); // 'return' | 'create'
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [returnQuantity, setReturnQuantity] = useState('');
  const [createForm, setCreateForm] = useState({ customer_id: '', quantity: '1' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      depositService.listDeposits({ limit: 50, status: filter === 'all' ? undefined : filter }),
      customerService.listCustomers({ limit: 50 }),
    ])
      .then(([depositResult, customerResult]) => {
        if (!active) return;
        setDeposits(depositResult.deposits || []);
        setCustomers(customerResult.customers || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load deposits.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, query, refreshKey]);

  const visibleDeposits = deposits.filter((deposit) => {
    const matchesStatus = filter === 'all' || deposit.status === filter;
    const searchText = `${deposit.depositNumber || ''} ${deposit.customerName || ''}`.toLowerCase();
    return matchesStatus && (!query || searchText.includes(query.toLowerCase()));
  });

  const closeModal = () => {
    setModalMode(null);
    setSelectedDeposit(null);
    setError('');
  };

  const openReturn = (deposit) => {
    setSelectedDeposit(deposit);
    setReturnQuantity(String(deposit.containers));
    setModalMode('return');
    setError('');
  };

  const openCreate = () => {
    setCreateForm({ customer_id: customers[0]?.id ? String(customers[0].id) : '', quantity: '1' });
    setModalMode('create');
    setError('');
  };

  const recordReturn = async (e) => {
    e.preventDefault();
    const quantity = Number(returnQuantity);
    if (
      !selectedDeposit ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > selectedDeposit.containers
    ) {
      setError('Enter a positive whole number no greater than the containers held.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const result = await depositService.returnDeposit(selectedDeposit.id, quantity);
      show(
        `${result.refunded_containers} container(s) returned • ${formatPeso(result.refund_amount)} refunded.`,
        'success'
      );
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to record the return.');
    } finally {
      setSaving(false);
    }
  };

  const createDeposit = async (e) => {
    e.preventDefault();
    const quantity = Number(createForm.quantity);
    if (!createForm.customer_id || !Number.isInteger(quantity) || quantity <= 0) {
      setError('Select a customer and enter a valid container quantity.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await depositService.createDeposit({
        customer_id: Number(createForm.customer_id) || createForm.customer_id,
        quantity,
        deposit_amount: quantity * DEFAULT_DEPOSIT_RATE,
        deposit_status: 'Held',
      });
      show('Container deposit recorded.', 'success');
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to record deposit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="deposits-page">
      <div className="page-head">
        <div>
          <h1>Container deposits</h1>
          <p className="sub">Track held gallon container deposits and process refunds.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={openCreate}>
            <Icon name="plus" size={16} />
            <span>Record deposit</span>
          </button>
        </div>
      </div>

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Held containers</span>
            <b>
              {deposits
                .filter((d) => d.status === 'Held')
                .reduce((sum, d) => sum + d.containers, 0)}
            </b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Funds held</span>
            <b>
              {formatPeso(
                deposits
                  .filter((d) => d.status === 'Held')
                  .reduce((sum, d) => sum + d.totalAmount, 0)
              )}
            </b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Refund rate</span>
            <b>{formatPeso(DEFAULT_DEPOSIT_RATE)}</b>
            <small>per container</small>
          </div>
        </article>
      </section>

      <div className="toolbar">
        <div className="chips">
          <button
            type="button"
            className={`chip ${filter === 'all' ? 'on' : ''}`}
            onClick={() => setFilter('all')}
          >
            All deposits
          </button>
          <button
            type="button"
            className={`chip ${filter === 'Held' ? 'on' : ''}`}
            onClick={() => setFilter('Held')}
          >
            Held
          </button>
          <button
            type="button"
            className={`chip ${filter === 'Refunded' ? 'on' : ''}`}
            onClick={() => setFilter('Refunded')}
          >
            Refunded
          </button>
        </div>
        <div className="toolbar-right">
          <input
            className="plain"
            type="search"
            placeholder="Search deposit or customer..."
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
          <LoadingState label="Loading container deposits..." />
        ) : !visibleDeposits.length ? (
          <EmptyState
            icon="package"
            title="No deposits recorded"
            description="Record a container deposit when issuing new gallon containers."
            action={
              <button type="button" className="btn" onClick={openCreate}>
                <Icon name="plus" size={16} />
                <span>Record deposit</span>
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="roomy">
              <thead>
                <tr>
                  <th>Deposit</th>
                  <th>Customer</th>
                  <th>Containers</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleDeposits.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>#{d.depositNumber}</strong>
                    </td>
                    <td>{d.customerName}</td>
                    <td>{d.containers}</td>
                    <td>
                      <strong>{formatPeso(d.totalAmount)}</strong>
                    </td>
                    <td>
                      {d.date
                        ? new Date(d.date).toLocaleDateString('en-PH', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td>
                      <StatusTag status={d.status} />
                    </td>
                    <td>
                      {d.status === 'Held' ? (
                        <button
                          type="button"
                          className="action-link"
                          onClick={() => openReturn(d)}
                        >
                          Record return
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Refunded</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={modalMode === 'return'}
        onClose={closeModal}
        title="Return containers &amp; refund"
        subtitle={
          selectedDeposit
            ? `#${selectedDeposit.depositNumber} • ${selectedDeposit.customerName}`
            : ''
        }
      >
        <form onSubmit={recordReturn}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Containers returned (max {selectedDeposit?.containers})</label>
            <input
              type="number"
              min="1"
              max={selectedDeposit?.containers}
              required
              value={returnQuantity}
              onChange={(e) => setReturnQuantity(e.target.value)}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Processing...' : 'Confirm return'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'create'}
        onClose={closeModal}
        title="Record container deposit"
        subtitle={`Standard rate: ${formatPeso(DEFAULT_DEPOSIT_RATE)} per container`}
      >
        <form onSubmit={createDeposit}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Customer</label>
            <select
              required
              value={createForm.customer_id}
              onChange={(e) => setCreateForm({ ...createForm, customer_id: e.target.value })}
            >
              <option value="">Select customer...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Number of containers</label>
            <input
              type="number"
              min="1"
              required
              value={createForm.quantity}
              onChange={(e) => setCreateForm({ ...createForm, quantity: e.target.value })}
            />
          </div>
          <div className="total-row">
            <span>Total deposit</span>
            <b>{formatPeso((Number(createForm.quantity) || 0) * DEFAULT_DEPOSIT_RATE)}</b>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Record deposit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
