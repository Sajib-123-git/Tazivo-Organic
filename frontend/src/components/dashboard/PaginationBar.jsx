import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaginationBar({ currentPage, totalItems, pageSize, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        marginTop: '1rem',
        paddingTop: '0.85rem',
        borderTop: '1px solid var(--border)',
        fontSize: '0.88rem',
      }}
    >
      <span style={{ color: 'var(--text-secondary)' }}>
        Showing {start}–{end} of {totalItems}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft size={15} /> Prev
        </button>
        <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>
          Page {currentPage} of {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
