import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;

        return (
          <div key={toast.id} className={`toast-item ${toast.type}`}>
            <Icon
              size={16}
              strokeWidth={1.5}
              style={{
                flexShrink: 0,
                color:
                  toast.type === 'success'
                    ? 'var(--status-success-text)'
                    : toast.type === 'error'
                      ? 'var(--status-error-text)'
                      : 'var(--text-muted)',
              }}
            />
            <span style={{ flex: 1 }}>{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-dim)',
                display: 'inline-flex',
                padding: '2px',
              }}
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
