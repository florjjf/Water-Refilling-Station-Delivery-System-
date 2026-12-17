import { useState, useEffect } from 'react';
import { settingService } from '../../api/settingService';
import { storeService } from '../../api/storeService';
import { useAuth } from '../../hooks/useAuth';
import { ROLES } from '../../config/constants';

export function SettingsPage() {
  const { user } = useAuth();
  const canEdit = user?.role === ROLES.OWNER;
  const canUpdateQr = [ROLES.OWNER, ROLES.STAFF].includes(user?.role);
  const activeStore = typeof localStorage !== 'undefined'
    ? (() => { try { return JSON.parse(localStorage.getItem('aguavita_active_store') || 'null'); } catch { return null; } })()
    : null;
  const activeStoreId = activeStore?.store_id || 'default';
  const qrStorageKey = `aguavita_store_qr_${activeStoreId}`;

  const [qrPreview, setQrPreview] = useState(
    () => activeStore?.ewallet_qr_url || localStorage.getItem(qrStorageKey) || '/assets/instapay-qr.png'
  );
  const [myStore, setMyStore] = useState(activeStore);
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    settingService.getAllSettings()
      .then((result) => {
        if (active) setSettings(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    storeService.getMyStore().then((s) => {
      if (active && s) {
        setMyStore(s);
        if (s.ewallet_qr_url) setQrPreview(s.ewallet_qr_url);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleQrFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      localStorage.setItem(qrStorageKey, dataUrl);
      setQrPreview(dataUrl);
      if (myStore?.store_id && !String(myStore.store_id).startsWith('store-')) {
        try {
          const updatedStore = await storeService.updateStore(myStore.store_id, { ewallet_qr_url: dataUrl });
          storeService.setActiveStore(updatedStore);
        } catch {
          // Saved under this store's key even if DB column isn't migrated yet
        }
      }
      setNotice('Store E-Wallet QR Code image updated!');
    };
    reader.readAsDataURL(file);
  };

  const startEdit = (setting) => {
    setEditing(setting.key);
    setEditValue(typeof setting.value === 'string' ? setting.value : JSON.stringify(setting.value, null, 2));
    setError('');
  };

  const saveEdit = async () => {
    const original = settings.find((setting) => setting.key === editing);
    if (!original) return;
    let value = editValue;
    if (typeof original.value !== 'string') {
      try {
        value = JSON.parse(editValue);
      } catch {
        setError('Enter valid JSON for this setting.');
        return;
      }
    }

    setSaving(true);
    setError('');
    try {
      const updated = await settingService.updateSetting(editing, { value });
      setSettings((current) => current.map((setting) => setting.key === updated.key ? updated : setting));
      setEditing(null);
      setNotice(`Saved "${updated.key}".`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this setting.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="sub">System configuration and station settings.</p>
        </div>
      </div>
      {notice && <p className="form-success" role="status">{notice}</p>}
      {error && !editing && <p className="form-error" role="alert">{error}</p>}
      {canUpdateQr && (
        <section className="card" style={{ padding: '1rem', marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <img
            src={qrPreview}
            alt="Store E-Wallet QR"
            style={{ width: 96, height: 96, objectFit: 'contain', background: '#fff', borderRadius: 8, padding: 4, border: '1px solid var(--border-color)' }}
          />
          <div style={{ flex: 1, minWidth: 220 }}>
            <h3 style={{ marginTop: 0, marginBottom: '0.25rem' }}>Store E-Wallet QR Code (GCash / Bank Transfer)</h3>
            <p className="sub" style={{ margin: '0 0 0.5rem' }}>Upload or update the QR image shown to customers and riders during checkout.</p>
            <input type="file" accept="image/*" onChange={handleQrFileChange} />
          </div>
        </section>
      )}
      <section className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <h3 style={{ marginTop: 0 }}>Yearly Plan &amp; Payroll Defaults</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          <div><small style={{ color: 'var(--text-muted)' }}>Subscription Plan</small><div><strong>AguaVita Yearly Plan (Active)</strong></div></div>
          <div><small style={{ color: 'var(--text-muted)' }}>Billing Cycle</small><div><strong>Annual / Yearly</strong></div></div>
          <div><small style={{ color: 'var(--text-muted)' }}>Default Rider Rate</small><div><strong>₱5.00 / gallon</strong></div></div>
          <div><small style={{ color: 'var(--text-muted)' }}>Payroll Schedule</small><div><strong>Weekly / Monthly</strong></div></div>
        </div>
      </section>
      <section className="card flush">
        <div className="table-wrap">
          <table className="roomy">
            <thead><tr><th>Key</th><th>Value</th><th>Description</th><th>Action</th></tr></thead>
            <tbody>
              {!loading && settings.map((setting) => (
                <tr key={setting.key}>
                  <td>{setting.key}</td>
                  <td>{typeof setting.value === 'string' ? setting.value : JSON.stringify(setting.value)}</td>
                  <td>{setting.description || '—'}</td>
                  <td>{canEdit ? <button className="action-link" onClick={() => startEdit(setting)}>Edit</button> : '—'}</td>
                </tr>
              ))}
              {loading && <tr><td colSpan="4">Loading settings…</td></tr>}
              {!loading && !error && !settings.length && <tr><td colSpan="4">No settings are configured.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <div className="modal-overlay" onClick={() => !saving && setEditing(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="setting-edit-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="setting-edit-title">Edit {editing}</h3>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-group">
              <label htmlFor="setting-value">Value</label>
              <textarea id="setting-value" value={editValue} onChange={(event) => setEditValue(event.target.value)} />
            </div>
            <div className="modal-actions">
              <button className="btn-outline" disabled={saving} onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn" disabled={saving} onClick={saveEdit}>{saving ? 'Saving…' : 'Save setting'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
