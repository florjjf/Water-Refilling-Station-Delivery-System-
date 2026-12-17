import { useEffect } from 'react';
import { Icon } from './Icon';

const STATUS_STYLE = {
  Pending: 'amber',
  Assigned: 'blue',
  'Out for delivery': 'cyan',
  Delivered: 'green',
  Completed: 'green',
  Cancelled: 'gray',
  Paid: 'green',
  Partial: 'amber',
  Unpaid: 'red',
  Free: 'purple',
  Held: 'amber',
  Refunded: 'green',
  'On duty': 'green',
  'Off duty': 'gray',
  Active: 'green',
  Occupied: 'amber',
  Inactive: 'gray',
  'In stock': 'green',
  'Low stock': 'amber',
};

export function StatusTag({ status, label }) {
  const text = label || status || 'Unknown';
  const variant = STATUS_STYLE[text] || 'gray';
  return (
    <span className={`tag ${variant}`}>
      <span className="tag-dot" aria-hidden="true" />
      {text}
    </span>
  );
}

export function LoadingState({ label = 'Loading data...' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ icon = 'droplet', title = 'Nothing here yet', description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, maxWidth = 480 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal"
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p className="modal-sub">{subtitle}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </div>
  );
}
