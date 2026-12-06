import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  inputLabel = '',
  inputPlaceholder = '',
  inputRequired = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (open) setInputValue('');
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(inputValue.trim());
  };

  return (
    <div
      className="drawer-backdrop"
      style={{ justifyContent: 'center', alignItems: 'center', padding: '1rem' }}
      onClick={onCancel}
    >
      <div
        className="card card-body"
        style={{ width: '100%', maxWidth: 450, padding: '1.5rem' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={20} color={confirmVariant === 'danger' ? '#dc2626' : '#2d6a4f'} />
            <h3 id="confirm-dialog-title" style={{ margin: 0, fontSize: '1.15rem' }}>
              {title}
            </h3>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: 0 }}>
          {message}
        </p>

        <form onSubmit={handleSubmit}>
          {inputLabel && (
            <div className="form-group">
              <label className="form-label" htmlFor="confirm-dialog-input">{inputLabel}</label>
              <input
                id="confirm-dialog-input"
                className="input"
                required={inputRequired}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={inputPlaceholder}
              />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-sm"
              style={{
                background: confirmVariant === 'danger' ? '#dc2626' : 'var(--green-800)',
                color: '#ffffff',
              }}
              disabled={loading}
            >
              {loading ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
