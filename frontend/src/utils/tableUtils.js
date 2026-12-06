/**
 * Paginate an array client-side and clamp currentPage cleanly.
 */
export function paginateItems(items, currentPage, pageSize = 8) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    page: safePage,
    totalPages,
    pagedItems: items.slice(start, start + pageSize),
  };
}

export function statusBadgeClass(status) {
  const s = String(status || '').toUpperCase();
  if (['APPROVED', 'ACTIVE', 'PAID', 'DELIVERED', 'IN_STOCK', 'RESOLVED'].includes(s)) {
    return 'badge-green';
  }
  if (['REJECTED', 'SUSPENDED', 'CANCELLED', 'FAILED', 'OUT_OF_STOCK', 'HIGH'].includes(s)) {
    return 'badge-red';
  }
  return 'badge-amber';
}
