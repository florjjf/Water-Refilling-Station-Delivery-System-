import { createContext, useState, useCallback, useRef } from 'react';
import { Icon } from '../components/common/Icon';

export const ToastContext = createContext(null);

const TOAST_ICONS = {
  info: 'info',
  success: 'check',
  warning: 'alert-circle',
  error: 'alert-circle',
};

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const hide = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const show = useCallback((message, type = 'info') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, type, id: Date.now() });
    timerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast, show, hide }}>
      {children}
      {toast && (
        <div className={`toast toast-${toast.type}`} role="alert">
          <Icon name={TOAST_ICONS[toast.type] || 'info'} size={17} />
          <span className="toast-msg">{toast.message}</span>
          <button type="button" className="toast-close" onClick={hide} aria-label="Dismiss notification">
            <Icon name="x" size={14} />
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
}
