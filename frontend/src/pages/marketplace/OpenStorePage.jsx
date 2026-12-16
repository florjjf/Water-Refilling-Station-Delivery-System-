import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { storeService } from '../../api/storeService';
import { useToast } from '../../hooks/useToast';
import { formatPhoneInput } from '../../utils/normalizers';
import { MALAYBALAY_BARANGAYS, getBarangayCoords } from '../../utils/malaybalayLocations';
import { BrandLogo } from '../../components/common/BrandLogo';

export function OpenStorePage() {
  const navigate = useNavigate();
  const { show } = useToast();
  const [form, setForm] = useState({
    name: '',
    description: 'Clean, safe drinking water refilling station & fast delivery.',
    barangay: 'Barangay 10 (Impalambong)',
    address: '',
    contact_number: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const coords = getBarangayCoords(form.barangay);
      await storeService.createStore({
        ...form,
        address: form.address ? `${form.address}, ${form.barangay}, Malaybalay City` : `${form.barangay}, Malaybalay City`,
        lat: coords.lat,
        lng: coords.lng,
      });
      show('Your online water refilling store is now open!', 'success');
      navigate('/staff/dashboard', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to open store.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', padding: '2rem 1.25rem', maxWidth: '640px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <BrandLogo size={36} subtitle="Seller Store Setup" />
        <Link to="/marketplace" className="btn-outline">
          &larr; Back to Stores
        </Link>
      </div>

      <section className="card" style={{ padding: '1.5rem' }}>
        <h1 style={{ marginTop: 0 }}>Open a Water Refilling Store</h1>
        <p className="sub">
          Launch your station on the AguaVita Marketplace so customers near your Malaybalay City barangay can order from you.
        </p>

        {error && <p className="form-error" role="alert">{error}</p>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          <div className="form-group">
            <label>Store / Station Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Rey's Pure Water Station"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Barangay (Malaybalay City)</label>
            <select
              value={form.barangay}
              onChange={(e) => setForm({ ...form, barangay: e.target.value })}
              required
            >
              {MALAYBALAY_BARANGAYS.map((b) => (
                <option key={b.name} value={b.name}>{b.name}, Malaybalay City</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Street / Purok</label>
            <input
              type="text"
              placeholder="e.g. Purok 5, Fortich St."
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Contact Number</label>
            <input
              type="tel"
              placeholder="0917 555 0100"
              value={form.contact_number}
              onChange={(e) => setForm({ ...form, contact_number: formatPhoneInput(e.target.value) })}
            />
          </div>

          <div className="form-group">
            <label>Store Description</label>
            <textarea
              rows="2"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Opening Store...' : 'Launch Store'}
          </button>
        </form>
      </section>
    </div>
  );
}
