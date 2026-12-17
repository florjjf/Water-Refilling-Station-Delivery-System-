import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHomePath } from '../../config/constants';
import { formatPhoneInput } from '../../utils/normalizers';
import { MALAYBALAY_BARANGAYS, OUTSIDE_MALAYBALAY, getBarangayCoords, isInsideMalaybalay } from '../../utils/malaybalayLocations';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Icon } from '../../components/common/Icon';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';

export function RegisterPage() {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    contact_number: '',
    barangay: 'Barangay 10 (Impalambong)',
    address: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const inside = isInsideMalaybalay(form.barangay, form.address);
      const coords = inside ? getBarangayCoords(form.barangay) : { lat: null, lng: null };
      await register({
        ...form,
        address: inside
          ? (form.address ? `${form.address}, ${form.barangay}, Malaybalay City` : `${form.barangay}, Malaybalay City`)
          : (form.address || OUTSIDE_MALAYBALAY),
        lat: coords.lat,
        lng: coords.lng,
      });
      navigate('/role-select', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError('');
    setLoading(true);
    try {
      await googleLogin(credential);
      navigate('/role-select', { replace: true });
    } catch (err) {
      setError(err?.message || 'Google Sign-Up failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="login-brand-glow" aria-hidden="true" />
        <div className="login-brand-inner">
          <BrandLogo size={44} subtitle="Customer Registration" theme="dark" />

          <div className="login-hero">
            <span className="hero-pill">
              <Icon name="droplet" size={14} />
              <span>Instant Customer Portal</span>
            </span>
            <h1>
              Fresh Water,
              <br />
              Delivered to You.
            </h1>
            <p>
              Create your AguaVita customer account with Google or email to request gallon
              refills, get unique QR codes for every order, and track deliveries in real time.
            </p>
          </div>

          <footer>
            <span>BARANGAY 10, IMPALAMBONG</span>
            <span>MALAYBALAY CITY &bull; BUKIDNON</span>
          </footer>
        </div>
      </section>

      <section className="login-form">
        <form onSubmit={handleSubmit}>
          <div className="login-form-header">
            <h2>Create account</h2>
            <p className="sub">Sign up with Google or create an email account.</p>
          </div>

          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onError={(msg) => setError(msg)}
            disabled={loading}
          />

          <div className="auth-divider">
            <span>or register with email</span>
          </div>

          <div className="form-group">
            <label>Full name</label>
            <input
              type="text"
              required
              placeholder="e.g. Maria Santos"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Email address</label>
            <input
              type="email"
              required
              placeholder="maria@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                <option key={b.name} value={b.name}>
                  {b.name}, Malaybalay City
                </option>
              ))}
              <option value={OUTSIDE_MALAYBALAY}>{OUTSIDE_MALAYBALAY}</option>
            </select>
            {form.barangay === OUTSIDE_MALAYBALAY && (
              <small style={{ color: 'var(--danger, #dc2626)', display: 'block', marginTop: '4px' }}>
                Note: Standard online ordering is only available inside Malaybalay City. Outside customers can contact a seller to request a special order.
              </small>
            )}
          </div>

          <div className="form-grid" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Phone number</label>
              <input
                type="tel"
                placeholder="0917 000 0000"
                value={form.contact_number}
                onChange={(e) => setForm({ ...form, contact_number: formatPhoneInput(e.target.value) })}
              />
            </div>
            <div className="form-group">
              <label>Password (min 6 chars)</label>
              <div className="pw">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Create password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="toggle"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} size={15} />
                </button>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Delivery address</label>
            <input
              type="text"
              placeholder="Street, Barangay, Malaybalay City"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          {error && (
            <p className="error" role="alert">
              <Icon name="alert-circle" size={16} />
              <span>{error}</span>
            </p>
          )}

          <button type="submit" className="btn btn-lg btn-block" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>

          <p className="help">
            Already have an account?{' '}
            <Link to="/login" className="link">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
