export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card card-body">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
        <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          {label}
        </span>
        {Icon && <Icon size={18} color="#2d6a4f" />}
      </div>
      <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--green-900)' }}>{value}</div>
      {hint && (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
          {hint}
        </div>
      )}
    </div>
  );
}
