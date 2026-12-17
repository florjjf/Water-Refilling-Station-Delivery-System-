import { useState, useEffect } from 'react';
import { storeService } from '../../api/storeService';
import { useToast } from '../../hooks/useToast';
import { LoadingState, Modal, StatusTag } from '../../components/common/UI';

export function AdminStoresPage() {
  const { show } = useToast();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', bir_id: '', barangay: '', address: '', is_active: true });
  const [saving, setSaving] = useState(false);

  const loadStores = () => {
    setLoading(true);
    storeService
      .listStores()
      .then((list) => setStores(Array.isArray(list) ? list : []))
      .catch(() => setStores([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStores();
  }, []);

  const openEdit = (store) => {
    setEditing(store);
    setForm({
      name: store.name || '',
      bir_id: store.bir_id || '',
      barangay: store.barangay || '',
      address: store.address || '',
      is_active: store.is_active !== false,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await storeService.updateStore(editing.store_id, form);
      show('Store updated successfully.', 'success');
      setEditing(null);
      loadStores();
    } catch (err) {
      show(err?.message || 'Unable to update store (seeded demo stores cannot be edited in DB).', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (store) => {
    if (!window.confirm(`Remove store "${store.name}"? Use this to remove scam or suspicious stores.`)) return;
    try {
      await storeService.deleteStore(store.store_id);
      show(`Store "${store.name}" removed.`, 'success');
      loadStores();
    } catch (err) {
      show(err?.message || 'Unable to delete store.', 'error');
    }
  };

  if (loading) return <LoadingState label="Loading all stores..." />;

  return (
    <div className="admin-stores-page">
      <div className="page-head">
        <div>
          <h1>Manage All Stores</h1>
          <p className="sub">Verify BIR (Store) IDs, edit store details, or remove suspicious / scam stores.</p>
        </div>
      </div>

      <section className="card flush">
        <div className="table-wrap">
          <table className="roomy">
            <thead>
              <tr>
                <th>Store Name</th>
                <th>BIR (Store) ID</th>
                <th>Barangay &amp; Address</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((s) => {
                const isDbStore = !String(s.store_id).startsWith('store-');
                return (
                  <tr key={s.store_id}>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.bir_id || '—'}</td>
                    <td>
                      <div>{s.barangay}</div>
                      <small style={{ color: 'var(--text-muted)' }}>{s.address}</small>
                    </td>
                    <td><StatusTag status={s.is_active === false ? 'Inactive' : 'Active'} /></td>
                    <td>
                      {isDbStore ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button type="button" className="action-link" onClick={() => openEdit(s)}>Edit</button>
                          <button type="button" className="action-link" style={{ color: 'var(--danger, #dc2626)' }} onClick={() => handleDelete(s)}>
                            Delete
                          </button>
                        </div>
                      ) : (
                        <small style={{ color: 'var(--text-muted)' }}>Default Demo Store</small>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit Store — ${editing?.name || ''}`}
      >
        <form onSubmit={handleSave} style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="form-group">
            <label>Store Name</label>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>BIR (Store) ID</label>
            <input type="text" value={form.bir_id} onChange={(e) => setForm({ ...form, bir_id: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Address</label>
            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            <span>Store Active (Visible on Marketplace)</span>
          </label>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
