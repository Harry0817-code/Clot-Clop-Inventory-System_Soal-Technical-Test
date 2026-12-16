import { useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';

const ITEMS_PER_PAGE = 10;
const MAX_VISIBLE_PAGES = 5;

const TYPE_CLASS_MAP = {
  Produksi: 'badge-type-in',
  Retur: 'badge-type-in',
  Distribusi: 'badge-type-out',
  'Barang Masuk': 'badge-type-in',
  'Barang Keluar': 'badge-type-out',
  'Barang Rusak': 'badge-type-damaged',
  'Penyesuaian Stok': 'badge-type-adjust',
};

function getVisiblePages(currentPage, totalPages, maxVisible = MAX_VISIBLE_PAGES) {
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const half = Math.floor(maxVisible / 2);
  let startPage = Math.max(1, currentPage - half);
  let endPage = startPage + maxVisible - 1;

  if (endPage > totalPages) {
    endPage = totalPages;
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  return Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index);
}

function formatActivityTime(timestamp) {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatQuantity(type, quantity) {
  const numericQty = Number(quantity) || 0;
  if (type === 'Produksi' || type === 'Retur' || type === 'Barang Masuk') {
    return `+${Math.abs(numericQty)}`;
  }
  if (type === 'Distribusi' || type === 'Barang Keluar' || type === 'Barang Rusak') {
    return `-${Math.abs(numericQty)}`;
  }
  return numericQty > 0 ? `+${numericQty}` : `${numericQty}`;
}

function StaffActivityTable({
  activities = [],
  currentPage: controlledPage,
  onPageChange,
}) {
  const [internalPage, setInternalPage] = useState(1);

  const totalItems = activities.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const rawPage = controlledPage ?? internalPage;
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedActivities = activities.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const visiblePages = getVisiblePages(currentPage, totalPages);

  const handlePageChange = (nextPage) => {
    const clampedPage = Math.min(Math.max(1, nextPage), totalPages);
    if (onPageChange) {
      onPageChange(clampedPage);
    } else {
      setInternalPage(clampedPage);
    }
  };

  const displayStart = totalItems === 0 ? 0 : startIndex + 1;
  const displayEnd = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);

  return (
    <section className="staff-activity-section" aria-labelledby="recent-activity-title">
      <div className="activity-section-header">
        <div className="activity-title-group">
          <span className="activity-title-icon" aria-hidden="true">
            <ClipboardList />
          </span>
          <div>
            <h2 id="recent-activity-title">Aktivitas Pencatatan Terbaru</h2>
            <p className="activity-subtitle">
              Riwayat barang masuk, barang keluar, dan barang rusak atau penyesuaian stok
            </p>
          </div>
        </div>
        <span className="activity-total-badge">{totalItems} Aktivitas</span>
      </div>

      <div className="activity-table-wrapper">
        <table className="activity-table">
          <thead>
            <tr>
              <th scope="col">Produk</th>
              <th scope="col">Jenis</th>
              <th scope="col">Tujuan / Asal</th>
              <th scope="col">Waktu</th>
              <th scope="col" className="col-quantity">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {paginatedActivities.length === 0 ? (
              <tr>
                <td colSpan={6} className="activity-empty-state">
                  Belum ada aktivitas pencatatan barang.
                </td>
              </tr>
            ) : (
              paginatedActivities.map((item) => {
                const badgeClass = TYPE_CLASS_MAP[item.type] || 'badge-type-adjust';
                const formattedQty = formatQuantity(item.type, item.quantity);
                const qtyClass = formattedQty.startsWith('+')
                  ? 'qty-positive'
                  : formattedQty.startsWith('-')
                    ? 'qty-negative'
                    : 'qty-neutral';

                return (
                  <tr key={item.id}>
                    <td>
                      <div className="product-cell">
                        <strong className="product-name">{item.productName}</strong>
                        <div className="product-meta">
                          <span>Warna: {item.color}</span>
                          <span>Ukuran: {item.size}</span>
                          <span className="product-sku">SKU: {item.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`activity-type-badge ${badgeClass}`}>
                        {item.type}
                      </span>
                    </td>
                    <td>{item.sourceOrDestination}</td>
                    <td className="activity-time">{formatActivityTime(item.recordedAt)}</td>
                    <td className={`col-quantity ${qtyClass}`}>
                      {formattedQty} pcs
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="activity-pagination-bar">
        <p className="pagination-summary">
          Menampilkan {displayStart}–{displayEnd} dari {totalItems} data (maks. 10 per halaman)
        </p>

        <nav className="pagination-controls" aria-label="Pagination aktivitas pencatatan">
          <button
            type="button"
            className="pagination-btn pagination-nav"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft />
            <span>Prev</span>
          </button>

          <ul className="pagination-pages">
            {visiblePages.map((pageNumber) => (
              <li key={pageNumber}>
                <button
                  type="button"
                  className={`pagination-btn ${pageNumber === currentPage ? 'is-active' : ''}`}
                  onClick={() => handlePageChange(pageNumber)}
                  aria-current={pageNumber === currentPage ? 'page' : undefined}
                >
                  {pageNumber}
                </button>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="pagination-btn pagination-nav"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Halaman berikutnya"
          >
            <span>Next</span>
            <ChevronRight />
          </button>
        </nav>
      </div>
    </section>
  );
}

export default StaffActivityTable;
