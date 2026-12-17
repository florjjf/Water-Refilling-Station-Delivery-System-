import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../api/authService';
import { getRoleHomePath } from '../../config/constants';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Icon } from '../../components/common/Icon';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { MultiDeviceFunnelModal } from '../../components/common/MultiDeviceFunnelModal';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { Modal } from '../../components/common/UI';

const ROLE_PORTALS = [
  { key: 'owner', label: 'Owner', email: 'owner@aguavita.local', desc: 'Admin & full control' },
  { key: 'staff', label: 'Staff', email: 'staff@aguavita.local', desc: 'Orders & dispatch' },
  { key: 'rider', label: 'Rider', email: 'rider@aguavita.local', desc: 'Assigned routes' },
  { key: 'customer', label: 'Customer', email: 'customer@aguavita.local', desc: 'Orders & balance' },
];

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [funnelOpen, setFunnelOpen] = useState(false);
  const [testerOpen, setTesterOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, googleLogin, updateSession, sessionExpiredMessage } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const roleParam = (searchParams.get('role') || '').toLowerCase();
    const match = ROLE_PORTALS.find((p) => p.key === roleParam);
    if (match) {
      setIdentifier(match.email);
    }
  }, [searchParams]);

  const getPostLoginPath = () => {
    const redirect = searchParams.get('redirect');
    if (redirect && redirect.startsWith('/')) return redirect;
    return '/role-select';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter your email or username.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      navigate(getPostLoginPath(), { replace: true });
    } catch (err) {
      setError(err?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTesterEnter = async (role, path) => {
    setError('');
    setLoading(true);
    try {
      const res = await authService.testerLogin(role);
      updateSession({ user: res.user, token: res.token });
      setTesterOpen(false);
      navigate(path, { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to launch Identity Tester.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError('');
    setLoading(true);
    try {
      await googleLogin(credential);
      navigate(getPostLoginPath(), { replace: true });
    } catch (err) {
      setError(err?.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="login-brand-glow" aria-hidden="true" />
        <div className="login-brand-inner">
          <BrandLogo size={44} subtitle="Delivery Manager" theme="dark" />

          <div className="login-hero">
            <span className="hero-pill">
              <Icon name="droplet" size={14} />
              <span>Pure Water &bull; Smart Dispatch</span>
            </span>
            <h1>
              Water for Life.
              <br />
              Care in Every Drop.
            </h1>
            <p>
              One unified platform for station owners, counter staff, delivery riders, and
              customers to track every gallon with QR-verified deliveries.
            </p>
          </div>

          <div className="login-highlights">
            <div className="highlight-item">
              <Icon name="qr-code" size={18} />
              <div>
                <strong>QR-Verified Orders</strong>
                <span>Unique QR code per order for instant delivery confirmation</span>
              </div>
            </div>
            <div className="highlight-item">
              <Icon name="shield" size={18} />
              <div>
                <strong>Google Auth &amp; 4-Digit Recovery</strong>
                <span>Sign in with Google or recover access via Gmail verification</span>
              </div>
            </div>
          </div>

          <footer>
            <span>BARANGAY 10, IMPALAMBONG</span>
            <span>MALAYBALAY CITY &bull; BUKIDNON</span>
          </footer>
        </div>
      </section>

      <section className="login-form">
        <form onSubmit={handleSubmit} noValidate>
          <div className="login-form-header">
            <div className="label-row">
              <h2>Welcome back</h2>
              <ThemeToggle />
            </div>
            <p className="sub">Sign in with your account or Google.</p>
          </div>

          {sessionExpiredMessage && (
            <div className="form-error" role="alert">
              {sessionExpiredMessage}
            </div>
          )}

          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onError={(msg) => setError(msg)}
            disabled={loading}
          />

          <div className="auth-divider">
            <span>or sign in with email</span>
          </div>

          <div className="form-group">
            <label htmlFor="login-identifier">Email or username</label>
            <input
              id="login-identifier"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="e.g. owner@aguavita.local"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </div>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="login-password">Password</label>
              <Link to="/forgot-password" className="link">
                Forgot password?
              </Link>
            </div>
            <div className="pw">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
                <span>{showPassword ? 'Hide' : 'Show'}</span>
              </button>
            </div>
          </div>

          {error && (
            <p className="error" role="alert">
              <Icon name="alert-circle" size={16} />
              <span>{error}</span>
            </p>
          )}

          <button type="submit" className="btn btn-lg btn-block" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner spinner-sm" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <Icon name="arrow-right" size={17} />
              </>
            )}
          </button>

          <button
            type="button"
            className="btn-outline btn-block"
            style={{ marginTop: '0.65rem', justifyContent: 'center' }}
            disabled={loading}
            onClick={() => setTesterOpen(true)}
          >
            <Icon name="shield" size={16} />
            <span>Identity Tester (Choose Role — Full Access)</span>
          </button>

          <div className="help" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span>
              New here?{' '}
              <Link to="/register" className="link">
                Create an account
              </Link>
            </span>
            <button
              type="button"
              className="action-link"
              onClick={() => setFunnelOpen(true)}
            >
              <Icon name="qr-code" size={14} /> Multi-Device Funnel
            </button>
          </div>
        </form>
      </section>

      <MultiDeviceFunnelModal open={funnelOpen} onClose={() => setFunnelOpen(false)} />

      <Modal
        open={testerOpen}
        onClose={() => setTesterOpen(false)}
        title="Identity Tester — Choose Role"
        subtitle="Jump directly into any portal with full customer, rider, staff, and owner access."
      >
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          {[
            { label: 'System Owner (Everything)', role: 'owner', path: '/admin/dashboard' },
            { label: 'Store Owner', role: 'owner', path: '/store-owner/dashboard' },
            { label: 'Store Staff', role: 'staff', path: '/store-staff/dashboard' },
            { label: 'Store Rider', role: 'rider', path: '/store-rider/dashboard' },
            { label: 'Customer (Marketplace)', role: 'customer', path: '/marketplace' },
            { label: 'Role Selector ("What are you?")', role: 'owner', path: '/role-select' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              className="btn-outline"
              style={{ justifyContent: 'space-between', padding: '0.75rem 1rem' }}
              disabled={loading}
              onClick={() => handleTesterEnter(item.role, item.path)}
            >
              <strong>{item.label}</strong>
              <span>&rarr;</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
