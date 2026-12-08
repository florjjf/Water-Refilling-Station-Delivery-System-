import { useState, useEffect } from 'react';
import { customerService } from '../../api/customerService';
import { orderService } from '../../api/orderService';
import { depositService } from '../../api/depositService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatPeso, ROLES } from '../../config/constants';
import { exportFormalPdf, formatPdfDateTime } from '../../utils/pdfExport';
import { formatPhoneInput } from '../../utils/normalizers';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

const recordId = (value) => {
  if (value && typeof value === 'object') return value.customer_id || value.id || value._id;
  return value;
};

export function CustomersPage() {
  const { user } = useAuth();
  const { show } = useToast();
  const canDelete = user?.role === ROLES.OWNER;

  const [customers, setCustomers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'delete'
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      customerService.listCustomers({ limit: 50, search: query }),
      orderService.listOrders({ limit: 50 }),
      depositService.listDeposits({ limit: 50 }),
    ])
      .then(([customerResult, orderResult, depositResult]) => {
        if (!active) return;
        const orderStats = new Map();
        (orderResult.orders || []).forEach((order) => {
          const id = recordId(order.customerId ?? order.customer_id);
          if (id == null) return;
          const current = orderStats.get(String(id)) || { totalOrders: 0, balance: 0 };
          current.totalOrders += 1;
          current.balance += order.balance;
          orderStats.set(String(id), current);
        });
        const heldDeposits = new Map();
        (depositResult.deposits || []).forEach((deposit) => {
          if (deposit.status !== 'Held') return;
          const id = recordId(deposit.customer_id);
          if (id == null) return;
          heldDeposits.set(String(id), (heldDeposits.get(String(id)) || 0) + deposit.containers);
        });
        setCustomers(
          (customerResult.customers || []).map((customer) => {
            const id = String(customer.id);
            const orders = orderStats.get(id) || { totalOrders: 0, balance: 0 };
            return {
              ...customer,
              totalOrders: orders.totalOrders,
              balance: orders.balance,
              depositsHeld: heldDeposits.get(id) || 0,
            };
          })
        );
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load customers.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, refreshKey]);

  const visibleCustomers = customers.filter((customer) => {
    if (filter === 'balances' && customer.balance <= 0) return false;
    if (filter === 'deposits' && customer.depositsHeld <= 0) return false;
    return true;
  });
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(visibleCustomers.length / pageSize));
  const pageCustomers = visibleCustomers.slice((page - 1) * pageSize, page * pageSize);

  const openCreate = () => {
    setSelectedCustomer(null);
    setForm({ name: '', phone: '', address: '' });
    setModalMode('create');
    setError('');
  };

  const openEdit = (customer) => {
    setSelectedCustomer(customer);
    setForm({
      name: customer.name,
      phone: customer.phone === '—' ? '' : customer.phone,
      address: customer.address === '—' ? '' : customer.address,
    });
    setModalMode('edit');
    setError('');
  };

  const openDelete = (customer) => {
    setSelectedCustomer(customer);
    setModalMode('delete');
    setError('');
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedCustomer(null);
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Customer name is required.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };
    try {
      if (modalMode === 'create') {
        await customerService.createCustomer(payload);
        show('Customer added successfully.', 'success');
      } else if (selectedCustomer) {
        await customerService.updateCustomer(selectedCustomer.id, payload);
        show('Customer profile updated.', 'success');
      }
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save customer.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedCustomer) return;
    setSaving(true);
    setError('');
    try {
      await customerService.deleteCustomer(selectedCustomer.id);
      show(`Deleted customer ${selectedCustomer.name}.`, 'success');
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="customers-page">
      <div className="page-head">
        <div>
          <h1>Customers</h1>
          <p className="sub">Manage customer accounts, balances, and container deposits.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn-outline"
            disabled={!visibleCustomers.length}
            onClick={() =>
              exportFormalPdf({
                filename: 'customers-report.pdf',
                title: 'Customer Directory & Balances Report',
                period: `As of ${formatPdfDateTime()}`,
                preparedBy: user?.full_name || user?.email || 'Station Staff',
                columns: ['Customer', 'Code', 'Phone', 'Orders', 'Deposits', 'Balance'],
                rows: visibleCustomers.map((c) => [
                  c.name,
                  c.code,
                  c.phone,
                  String(c.totalOrders),
                  String(c.depositsHeld),
                  formatPeso(c.balance),
                ]),
                totals: [
                  { label: 'Total Customers', value: String(visibleCustomers.length) },
                  {
                    label: 'Total Outstanding Balance',
                    value: formatPeso(visibleCustomers.reduce((s, c) => s + Number(c.balance || 0), 0)),
                  },
                ],
              })
            }
          >
            <Icon name="download" size={16} />
            <span>Export PDF</span>
          </button>
          <button type="button" className="btn" onClick={openCreate}>
            <Icon name="plus" size={16} />
            <span>New customer</span>
          </button>
        </div>
      </div>

      <section className="stats">
        <article className="card stat">
          <div>
            <span>Total customers</span>
            <b>{customers.length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>With balance</span>
            <b>{customers.filter((c) => c.balance > 0).length}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Total orders</span>
            <b>{customers.reduce((s, c) => s + (c.totalOrders || 0), 0)}</b>
          </div>
        </article>
        <article className="card stat">
          <div>
            <span>Deposits held</span>
            <b>{customers.reduce((s, c) => s + (c.depositsHeld || 0), 0)}</b>
          </div>
        </article>
      </section>

      <div className="toolbar">
        <div className="chips">
          <button
            type="button"
            className={`chip ${filter === 'all' ? 'on' : ''}`}
            onClick={() => {
              setFilter('all');
              setPage(1);
            }}
          >
            All customers
          </button>
          <button
            type="button"
            className={`chip ${filter === 'balances' ? 'on' : ''}`}
            onClick={() => {
              setFilter('balances');
              setPage(1);
            }}
          >
            With balance
          </button>
          <button
            type="button"
            className={`chip ${filter === 'deposits' ? 'on' : ''}`}
            onClick={() => {
              setFilter('deposits');
              setPage(1);
            }}
          >
            With deposits
          </button>
        </div>
        <div className="toolbar-right">
          <input
            className="plain"
            type="search"
            placeholder="Search customer..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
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
          <LoadingState label="Loading customers..." />
        ) : !pageCustomers.length ? (
          <EmptyState
            icon="users"
            title="No customers found"
            description="Add your first customer or adjust your search filter."
            action={
              <button type="button" className="btn" onClick={openCreate}>
                <Icon name="plus" size={16} />
                <span>Add customer</span>
              </button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="roomy">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th>Orders</th>
                    <th>Deposits</th>
                    <th>Balance</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageCustomers.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.name}</strong>
                        <br />
                        <small>{c.code}</small>
                      </td>
                      <td>{c.phone}</td>
                      <td>{c.address}</td>
                      <td>{c.totalOrders}</td>
                      <td>
                        {c.depositsHeld > 0 ? (
                          <StatusTag status="Held" label={`${c.depositsHeld} held`} />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <strong style={{ color: c.balance > 0 ? '#b91c1c' : undefined }}>
                          {formatPeso(c.balance)}
                        </strong>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="action-link" onClick={() => openEdit(c)}>
                            Edit
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="action-link action-link-danger"
                              onClick={() => openDelete(c)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pager">
              <small>
                Showing {pageCustomers.length} of {visibleCustomers.length} records
              </small>
              <div>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="pg">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <Modal
        open={modalMode === 'create' || modalMode === 'edit'}
        onClose={closeModal}
        title={modalMode === 'create' ? 'Add new customer' : 'Edit customer'}
        subtitle={
          modalMode === 'create'
            ? 'Create a customer profile for water refill orders.'
            : selectedCustomer?.code
        }
      >
        <form onSubmit={handleSave}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Full name</label>
            <input
              type="text"
              required
              placeholder="e.g. Maria Santos"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Phone number</label>
            <input
              type="tel"
              placeholder="e.g. 0917 123 4567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
            />
          </div>
          <div className="form-group">
            <label>Delivery address</label>
            <textarea
              rows={2}
              placeholder="Street, Barangay, Landmark..."
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : modalMode === 'create' ? 'Create customer' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'delete'}
        onClose={closeModal}
        title="Delete customer"
        subtitle="This action cannot be undone."
      >
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <p>
          Are you sure you want to remove <strong>{selectedCustomer?.name}</strong> from the customer
          directory?
        </p>
        <div className="modal-actions">
          <button type="button" className="btn-outline" onClick={closeModal}>
            Cancel
          </button>
          <button type="button" className="btn-danger" disabled={saving} onClick={handleDelete}>
            {saving ? 'Deleting...' : 'Delete customer'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
