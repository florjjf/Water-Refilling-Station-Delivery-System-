import { useState, useEffect } from 'react';
import { settingService } from '../../api/settingService';

export function AdminSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSetting, setSelectedSetting] = useState(null);
  const [value, setValue] = useState('');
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
    return () => { active = false; };
  }, []);

  const editSetting = (setting) => {
    setSelectedSetting(setting);
    setValue(typeof setting.value === 'string' ? setting.value : JSON.stringify(setting.value, null, 2));
    setError('');
  };

  const saveSetting = async () => {
    let nextValue = value;
    if (typeof selectedSetting.value !== 'string') {
      try {
        nextValue = JSON.parse(value);
      } catch {
        setError('Enter valid JSON for this setting.');
        return;
      }
    }

    setSaving(true);
    setError('');
    try {
      const updated = await settingService.updateSetting(selectedSetting.key, { value: nextValue });
      setSettings((current) => current.map((setting) => setting.key === updated.key ? updated : setting));
      setSelectedSetting(null);
      setNotice(`Saved "${updated.key}".`);
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this setting.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-settings-page">
      <div className="page-head">
        <div>
          <h1>System settings</h1>
          <p className="sub">Configure system-wide settings.</p>
        </div>
      </div>
      {notice && <p className="form-success" role="status">{notice}</p>}
      {error && !selectedSetting && <p className="form-error" role="alert">{error}</p>}
      <section className="card flush">
        <div className="table-wrap">
          <table className="roomy">
            <thead><tr><th>Setting</th><th>Value</th><th>Action</th></tr></thead>
            <tbody>
              {!loading && settings.map((setting) => (
                <tr key={setting.key}>
                  <td><strong>{setting.key}</strong></td>
                  <td><code>{typeof setting.value === 'string' ? setting.value : JSON.stringify(setting.value)}</code></td>
                  <td><button className="action-link" onClick={() => editSetting(setting)}>Edit</button></td>
                </tr>
              ))}
              {loading && <tr><td colSpan="3">Loading settings…</td></tr>}
              {!loading && !error && !settings.length && <tr><td colSpan="3">No settings are configured.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {selectedSetting && (
        <div className="modal-overlay" onClick={() => !saving && setSelectedSetting(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="setting-edit-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="setting-edit-title">Edit {selectedSetting.key}</h3>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="form-group">
              <label htmlFor="setting-value">Value</label>
              {typeof selectedSetting.value === 'string'
                ? <textarea id="setting-value" value={value} onChange={(event) => setValue(event.target.value)} />
                : <textarea id="setting-value" rows="8" value={value} onChange={(event) => setValue(event.target.value)} />}
            </div>
            <div className="modal-actions">
              <button className="btn-outline" disabled={saving} onClick={() => setSelectedSetting(null)}>Cancel</button>
              <button className="btn" disabled={saving} onClick={saveSetting}>{saving ? 'Saving…' : 'Save setting'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
