import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function AlertBanner({ type = 'error', message }) {
  if (!message) return null;

  const icon =
    type === 'success' ? (
      <CheckCircle2 size={18} />
    ) : type === 'info' ? (
      <Info size={18} />
    ) : (
      <AlertCircle size={18} />
    );

  return (
    <div className={`alert alert-${type}`} role="alert">
      <span style={{ flexShrink: 0, marginTop: 2 }}>{icon}</span>
      <span>{message}</span>
    </div>
  );
}
