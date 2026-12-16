import { useState, useEffect } from 'react';
import { authService } from '../../api/authService';
import { customerService } from '../../api/customerService';
import { riderService } from '../../api/riderService';
import { ROLES } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { formatPhoneInput } from '../../utils/normalizers';
import { EmptyState, LoadingState, Modal, StatusTag } from '../../components/common/UI';
import { Icon } from '../../components/common/Icon';

const roleOptions = Object.values(ROLES);

export function AdminStaffPage() {
  const { user: currentUser } = useAuth();
  const { show } = useToast();

  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [draftRoles, setDraftRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [modalMode, setModalMode] = useState(null); // 'create' | 'link'
  const [selectedUser, setSelectedUser] = useState(null);
  const [createForm, setCreateForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: ROLES.STAFF,
    staff_role: 'cashier',
    contact_number: '',
    address: '',
  });
  const [linkForm, setLinkForm] = useState({ customer_id: '', rider_id: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      authService.listUsers(),
      customerService.listCustomers({ limit: 50 }).catch(() => ({ customers: [] })),
      riderService.listRiders({ limit: 50 }).catch(() => ({ riders: [] })),
    ])
      .then(([userList, customerRes, riderRes]) => {
        if (!active) return;
        setUsers(userList || []);
        setCustomers(customerRes.customers || []);
        setRiders(riderRes.riders || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load user accounts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const closeModal = () => {
    setModalMode(null);
    setSelectedUser(null);
    setError('');
  };

  const saveRole = async (account) => {
    const role = draftRoles[account.id] || account.role;
    if (role === account.role) return;
    setSavingId(account.id);
    setError('');
    try {
      const updated = await authService.updateUserRole(account.id, role);
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setDraftRoles((current) => {
        const next = { ...current };
        delete next[account.id];
        return next;
      });
      show(`Updated role for ${updated.email || updated.full_name}.`, 'success');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update account role.');
    } finally {
      setSavingId(null);
    }
  };

  const openCreate = () => {
    setCreateForm({
      full_name: '',
      email: '',
      password: '',
      role: ROLES.STAFF,
      staff_role: 'cashier',
      contact_number: '',
      address: '',
    });
    setModalMode('create');
    setError('');
  };

  const openLink = (account) => {
    setSelectedUser(account);
    setLinkForm({
      customer_id: account.customer_id ? String(account.customer_id) : '',
      rider_id: account.rider_id ? String(account.rider_id) : '',
    });
    setModalMode('link');
    setError('');
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await authService.createUser(createForm);
      show(`Account created for ${createForm.full_name} (${createForm.role}).`, 'success');
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to create user account.');
    } finally {
      setSaving(false);
    }
  };

  const handleLinkProfile = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSaving(true);
    setError('');
    try {
      await authService.linkUserProfile(selectedUser.id, {
        customer_id: linkForm.customer_id ? Number(linkForm.customer_id) : null,
        rider_id: linkForm.rider_id ? Number(linkForm.rider_id) : null,
      });
      show('Profile link updated.', 'success');
      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (requestError) {
      setError(requestError.message || 'Unable to link profile.');
    } finally {
      setSaving(false);
    }
  };

  const customerNameById = new Map(customers.map((c) => [String(c.id), c.name]));
  const riderNameById = new Map(riders.map((r) => [String(r.id), r.fullName]));

  return (
    <div className="admin-staff-page">
      <div className="page-head">
        <div>
          <h1>Users &amp; Staff</h1>
          <p className="sub">
            Create real staff, rider, and customer accounts and link them to operational profiles.
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={openCreate}>
            <Icon name="plus" size={16} />
            <span>Add user</span>
          </button>
        </div>
      </div>

      {error && !modalMode && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <section className="card flush">
        {loading ? (
          <LoadingState label="Loading user accounts..." />
        ) : !users.length ? (
          <EmptyState
            icon="users"
            title="No accounts found"
            description="Create user accounts to grant portal access."
          />
        ) : (
          <div className="table-wrap">
            <table className="roomy">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Email</th>
                  <th>Linked Profile</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => {
                  const isCurrentUser =
                    String(account.id) === String(currentUser?.id || currentUser?._id);
                  const selectedRole = draftRoles[account.id] || account.role;
                  const linkedCustomer = account.customer_id
                    ? customerNameById.get(String(account.customer_id)) ||
                      `Customer #${account.customer_id}`
                    : null;
                  const linkedRider = account.rider_id
                    ? riderNameById.get(String(account.rider_id)) || `Rider #${account.rider_id}`
                    : null;

                  return (
                    <tr key={account.id}>
                      <td>
                        <strong>{account.full_name || account.username || account.id}</strong>
                        {account.role === 'staff' && account.staff_role && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Staff Role: <strong>{account.staff_role}</strong>
                          </div>
                        )}
                      </td>
                      <td>{account.email || '—'}</td>
                      <td>
                        {linkedCustomer ? (
                          <StatusTag status="Active" label={`Customer: ${linkedCustomer}`} />
                        ) : linkedRider ? (
                          <StatusTag status="Assigned" label={`Rider: ${linkedRider}`} />
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Station Account</span>
                        )}
                      </td>
                      <td>
                        <select
                          className="plain"
                          style={{ minWidth: 130, padding: '6px 10px' }}
                          aria-label={`Role for ${account.email || account.id}`}
                          value={selectedRole}
                          disabled={isCurrentUser || savingId === account.id}
                          onChange={(event) =>
                            setDraftRoles((current) => ({
                              ...current,
                              [account.id]: event.target.value,
                            }))
                          }
                        >
                          {roleOptions.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="action-link"
                            disabled={
                              isCurrentUser ||
                              savingId === account.id ||
                              selectedRole === account.role
                            }
                            onClick={() => saveRole(account)}
                          >
                            {savingId === account.id
                              ? 'Saving...'
                              : isCurrentUser
                              ? 'Current'
                              : 'Save role'}
                          </button>
                          <button
                            type="button"
                            className="action-link"
                            onClick={() => openLink(account)}
                          >
                            Link profile
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={modalMode === 'create'}
        onClose={closeModal}
        title="Create user account"
        subtitle="Riders and customers automatically receive a linked operational profile."
      >
        <form onSubmit={handleCreateUser}>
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
              placeholder="e.g. Elena Cruz"
              value={createForm.full_name}
              onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              required
              placeholder="elena@aguavita.local"
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Create a password"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Role</label>
            <select
              value={createForm.role}
              onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
            >
              {roleOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          {createForm.role === ROLES.STAFF && (
            <div className="form-group">
              <label>Staff Sub-Role</label>
              <select
                value={createForm.staff_role || 'cashier'}
                onChange={(e) => setCreateForm({ ...createForm, staff_role: e.target.value })}
              >
                <option value="cashier">Cashier (Orders, Customers, Payments)</option>
                <option value="dispatcher">Dispatcher (Orders, Deliveries, Riders, Routes)</option>
                <option value="auditor">Auditor (Read-only Audit, Payroll &amp; Reports)</option>
              </select>
            </div>
          )}
          {(createForm.role === ROLES.RIDER || createForm.role === ROLES.CUSTOMER) && (
            <div className="form-group">
              <label>Contact number</label>
              <input
                type="tel"
                placeholder="0917 000 0000"
                value={createForm.contact_number}
                onChange={(e) => setCreateForm({ ...createForm, contact_number: formatPhoneInput(e.target.value) })}
              />
            </div>
          )}
          {createForm.role === ROLES.CUSTOMER && (
            <div className="form-group">
              <label>Delivery address</label>
              <input
                type="text"
                placeholder="Barangay 10, Malaybalay City"
                value={createForm.address}
                onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
              />
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Creating...' : 'Create account'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={modalMode === 'link'}
        onClose={closeModal}
        title="Link operational profile"
        subtitle={selectedUser?.full_name || selectedUser?.email}
      >
        <form onSubmit={handleLinkProfile}>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-group">
            <label>Linked customer profile (for Customer Portal)</label>
            <select
              value={linkForm.customer_id}
              onChange={(e) => setLinkForm({ ...linkForm, customer_id: e.target.value })}
            >
              <option value="">None</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (#{c.id})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Linked rider profile (for Rider Portal)</label>
            <select
              value={linkForm.rider_id}
              onChange={(e) => setLinkForm({ ...linkForm, rider_id: e.target.value })}
            >
              <option value="">None</option>
              {riders.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.fullName} (#{r.id})
                </option>
              ))}
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-outline" onClick={closeModal}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save link'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
