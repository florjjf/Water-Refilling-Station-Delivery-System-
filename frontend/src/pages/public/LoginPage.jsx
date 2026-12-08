import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHomePath } from '../../config/constants';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Icon } from '../../components/common/Icon';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';

const ROLE_PORTALS = [
  { label: 'Owner', email: 'owner@aguavita.local', desc: 'Admin & full control' },
  { label: 'Staff', email: 'staff@aguavita.local', desc: 'Orders & dispatch' },
  { label: 'Rider', email: 'rider@aguavita.local', desc: 'Assigned routes' },
  { label: 'Customer', email: 'customer@aguavita.local', desc: 'Orders & balance' },
];

export function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, googleLogin, sessionExpiredMessage } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter your email or username.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await login(identifier.trim(), password);
      navigate(getRoleHomePath(result.user?.role), { replace: true });
    } catch (err) {
      setError(err?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError('');
    setLoading(true);
    try {
      const result = await googleLogin(credential);
      navigate(getRoleHomePath(result.user?.role), { replace: true });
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
            <h2>Welcome back</h2>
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

          <div className="portal-quick-switch">
            <span className="quick-label">
              Quick-fill portal account (demo password: <code>AguaVita123!</code>):
            </span>
            <div className="quick-chips">
              {ROLE_PORTALS.map((portal) => (
                <button
                  key={portal.label}
                  type="button"
                  className={`quick-chip ${identifier === portal.email ? 'active' : ''}`}
                  onClick={() => {
                    setIdentifier(portal.email);
                    setError('');
                  }}
                  title={portal.desc}
                >
                  {portal.label}
                </button>
              ))}
            </div>
          </div>

          <p className="help">
            New customer?{' '}
            <Link to="/register" className="link">
              Create an account
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
