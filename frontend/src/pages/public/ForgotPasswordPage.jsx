import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../api/authService';
import { useToast } from '../../hooks/useToast';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Icon } from '../../components/common/Icon';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { show } = useToast();

  const [step, setStep] = useState(1); // 1: request, 2: verify 4-digit code, 3: set password
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.endsWith('@gmail.com')) {
      const msg = 'You are not using a Gmail account. Password reset codes can only be sent to an @gmail.com address.';
      setError(msg);
      show(msg, 'error');
      return;
    }
    setLoading(true);
    try {
      await authService.forgotPassword({ email: trimmed });
      show('4-digit verification code sent to your Gmail.', 'success');
      setStep(2);
    } catch (err) {
      setError(err?.message || 'Unable to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(code.trim())) {
      setError('Enter the 4-digit code sent to your email.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authService.verifyResetCode({ email: email.trim(), code: code.trim() });
      setStep(3);
    } catch (err) {
      setError(err?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authService.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      show('Password updated! You can now sign in with your new password.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-brand">
        <div className="login-brand-glow" aria-hidden="true" />
        <div className="login-brand-inner">
          <BrandLogo size={44} subtitle="Account Recovery" theme="dark" />
          <div className="login-hero">
            <span className="hero-pill">
              <Icon name="shield" size={14} />
              <span>4-Digit Email Verification</span>
            </span>
            <h1>
              Reset Your
              <br />
              Password Safely.
            </h1>
            <p>
              We send a 4-digit verification code directly via Google email service so you can
              verify your identity and regain access quickly.
            </p>
          </div>
          <footer>
            <span>BARANGAY 10, IMPALAMBONG</span>
            <span>MALAYBALAY CITY &bull; BUKIDNON</span>
          </footer>
        </div>
      </section>

      <section className="login-form">
        {step === 1 && (
          <form onSubmit={handleSendCode}>
            <div className="login-form-header">
              <h2>Forgot password</h2>
              <p className="sub">Step 1 of 3 &bull; Request a 4-digit verification code.</p>
            </div>

            <div className="form-group">
              <label>Account email</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {error && (
              <p className="error" role="alert">
                <Icon name="alert-circle" size={16} />
                <span>{error}</span>
              </p>
            )}

            <button type="submit" className="btn btn-lg btn-block" disabled={loading}>
              {loading ? 'Sending 4-digit code...' : 'Send 4-Digit Code'}
            </button>

            <p className="help">
              Remembered your password?{' '}
              <Link to="/login" className="link">
                Back to sign in
              </Link>
            </p>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyCode}>
            <div className="login-form-header">
              <h2>Enter 4-digit code</h2>
              <p className="sub">
                Step 2 of 3 &bull; Sent to <strong>{email}</strong>
              </p>
            </div>

            <div className="form-group">
              <label>4-digit verification code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                required
                className="code-input-4"
                placeholder="1234"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
            </div>

            {error && (
              <p className="error" role="alert">
                <Icon name="alert-circle" size={16} />
                <span>{error}</span>
              </p>
            )}

            <button type="submit" className="btn btn-lg btn-block" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>

            <p className="help">
              <button
                type="button"
                className="link"
                onClick={() => {
                  setStep(1);
                  setError('');
                }}
              >
                Resend a new code
              </button>
            </p>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword}>
            <div className="login-form-header">
              <h2>Set new password</h2>
              <p className="sub">Step 3 of 3 &bull; Choose a strong password.</p>
            </div>

            <div className="form-group">
              <label>New password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Confirm new password</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="error" role="alert">
                <Icon name="alert-circle" size={16} />
                <span>{error}</span>
              </p>
            )}

            <button type="submit" className="btn btn-lg btn-block" disabled={loading}>
              {loading ? 'Updating password...' : 'Change Password'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
