import { useEffect, useState, useCallback } from 'react';
import { authService } from '../../api/authService';
import { Icon } from './Icon';

export function HumanVerification({ value, onChange, onTokenChange, refreshTrigger = 0 }) {
  const [prompt, setPrompt] = useState('Loading...');
  const [loading, setLoading] = useState(true);

  const loadChallenge = useCallback(() => {
    setLoading(true);
    authService
      .getHumanChallenge()
      .then((res) => {
        setPrompt(res?.prompt || '');
        onTokenChange?.(res?.token || '');
        onChange?.('');
      })
      .catch(() => {
        setPrompt('Unable to load challenge');
        onTokenChange?.('');
      })
      .finally(() => setLoading(false));
  }, [onChange, onTokenChange]);

  useEffect(() => {
    loadChallenge();
  }, [refreshTrigger]);

  return (
    <div className="human-check-box">
      <div className="human-check-head">
        <span className="human-check-label">
          <Icon name="shield" size={14} />
          <span>Human Verification</span>
        </span>
        <button
          type="button"
          className="human-refresh"
          onClick={loadChallenge}
          disabled={loading}
          title="New verification challenge"
        >
          <Icon name="refresh" size={13} />
          <span>New</span>
        </button>
      </div>
      <div className="human-check-row">
        <span className="human-prompt" aria-live="polite">
          {loading ? 'Loading...' : prompt}
        </span>
        <input
          type="number"
          inputMode="numeric"
          placeholder="Answer"
          required
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          aria-label="Human verification answer"
        />
      </div>
    </div>
  );
}
