import { ChevronLeft, ChevronRight } from 'lucide-react';

function HostPagination({ currentPage, totalPages, totalEntries, pageSize, onPageChange }) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const safePage = Math.min(Math.max(1, currentPage || 1), safeTotalPages);
  const startEntry = totalEntries ? (safePage - 1) * pageSize + 1 : 0;
  const endEntry = Math.min(safePage * pageSize, totalEntries || 0);

  return (
    <div className="host-pagination">
      <span className="host-pagination__info">
        Showing {startEntry} to {endEntry} of {totalEntries} entries
      </span>
      <div className="host-pagination__controls">
        <button
          type="button"
          className="host-pagination__btn"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={16} strokeWidth={2} />
          <span>Prev</span>
        </button>
        <span className="host-pagination__page">
          {safePage} / {safeTotalPages}
        </span>
        <button
          type="button"
          className="host-pagination__btn"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= safeTotalPages}
          aria-label="Next page"
        >
          <span>Next</span>
          <ChevronRight size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

export default HostPagination;
