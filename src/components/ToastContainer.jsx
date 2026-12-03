import { useToast } from '../context/ToastContext';
import './ToastContainer.css';

const ICON_BY_TYPE = {
  success: '✓',
  warning: '!',
  error: '✕',
  info: 'ℹ',
};

const ToastContainer = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-item toast-${toast.type}`}>
          <span className="toast-badge-icon" aria-hidden="true">
            {ICON_BY_TYPE[toast.type] || 'ℹ'}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close-btn"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
