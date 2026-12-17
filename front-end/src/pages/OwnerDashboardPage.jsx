import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  History,
  Search,
} from 'lucide-react';
import { getAllActivityInventoryRecordForOwner } from '../utils/network-data';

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
  if (Number.isNaN(date.getTime())) return String(timestamp);

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatQuantity(recordType, quantity) {
  const numericQty = Number(quantity) || 0;
  if (recordType === 'Produksi' || recordType === 'Retur' || recordType === 'Barang Masuk') {
    return `+${Math.abs(numericQty)}`;
  }
  if (recordType === 'Distribusi' || recordType === 'Barang Keluar' || recordType === 'Barang Rusak') {
    return `-${Math.abs(numericQty)}`;
  }
  return numericQty > 0 ? `+${numericQty}` : `${numericQty}`;
}

function normalizeOwnerRecords(rawData) {
  const items = Array.isArray(rawData)
    ? rawData
    : rawData?.records || rawData?.activities || rawData?.data || [];

  return items.map((item, index) => ({
    id: item.id ?? `${item.sku ?? 'rec'}-${item.updated_at ?? item.updatedAt ?? index}-${index}`,
    name: item.name || item.productName || '-',
    color: item.color || '-',
    size: item.size || '-',
    sku: item.sku || '-',
    recordType: item.record_type || item.recordType || item.type || '-',
    sourceOrDestination: item.source_or_destination || item.sourceOrDestination || '-',
    fullname: item.fullname || item.recorded_by || item.recordedBy || '-',
    updatedAt: item.updated_at || item.updatedAt || item.created_at || item.createdAt || '',
    quantity: Number(item.quantity ?? item.updated_stock ?? item.updatedStock ?? 0),
  }));
}

function renderSortIcon(activeField, activeDirection, field) {
  if (activeField !== field) {
    return <ArrowUpDown className="sort-icon-muted" aria-hidden="true" />;
  }
  return activeDirection === 'asc' ? (
    <ArrowUp className="sort-icon-active" aria-hidden="true" />
  ) : (
    <ArrowDown className="sort-icon-active" aria-hidden="true" />
  );
}

function OwnerDashboardPage() {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('updatedAt'); // 'updatedAt' | 'quantity'
  const [sortDirection, setSortDirection] = useState('desc'); // 'asc' | 'desc'
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let isCancelled = false;

    const fetchOwnerHistory = async () => {
      setIsLoading(true);
      try {
        const { error, data } = await getAllActivityInventoryRecordForOwner();
        if (isCancelled) return;

        if (!error && data) {
          setRecords(normalizeOwnerRecords(data));
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Gagal memuat riwayat pergerakan stok:', err);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchOwnerHistory();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setCurrentPage(1);
  };

  const handleToggleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
    setCurrentPage(1);
  };

  const filteredAndSortedRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = !query
      ? records
      : records.filter((item) => {
          const searchableFields = [
            item.name,
            item.color,
            item.sku,
            item.recordType,
            item.sourceOrDestination,
            item.fullname,
          ];
          return searchableFields.some((value) =>
            String(value || '').toLowerCase().includes(query)
          );
        });

    return [...filtered].sort((a, b) => {
      let comparison = 0;

      if (sortField === 'updatedAt') {
        const timeA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const timeB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        comparison = (Number.isNaN(timeA) ? 0 : timeA) - (Number.isNaN(timeB) ? 0 : timeB);
      } else if (sortField === 'quantity') {
        comparison = a.quantity - b.quantity;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [records, searchQuery, sortField, sortDirection]);

  const totalItems = filteredAndSortedRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedRecords = filteredAndSortedRecords.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );
  const visiblePages = getVisiblePages(safePage, totalPages);

  const displayStart = totalItems === 0 ? 0 : startIndex + 1;
  const displayEnd = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);

  return (
    <div className="owner-dashboard">
      {/* Section Pertama: Judul & Ringkasan Halaman */}
      <section className="owner-hero-section" aria-labelledby="owner-history-title">
        <div className="owner-hero-content">
          <span className="staff-welcome-eyebrow">Dashboard Owner</span>
          <h1 id="owner-history-title">Riwayat Pergerakan Stok</h1>
          <p className="owner-hero-subtitle">
            Pantau seluruh aktivitas barang masuk, distribusi keluar, barang rusak, dan penyesuaian stok secara menyeluruh.
          </p>
        </div>

        <div className="owner-hero-badge">
          <span className="owner-hero-badge-icon" aria-hidden="true">
            <History />
          </span>
          <div className="owner-hero-badge-text">
            <span className="owner-badge-label">Total Catatan</span>
            <strong className="owner-badge-value">{totalItems}</strong>
          </div>
        </div>
      </section>

      {/* Section Kedua: Pencarian, Tabel Riwayat, dan Pagination */}
      <section className="owner-history-section" aria-label="Tabel Riwayat Pergerakan Stok">
        <div className="owner-table-toolbar">
          <div className="owner-search-box">
            <Search aria-hidden="true" />
            <input
              type="text"
              placeholder="Cari nama produk, warna, SKU, jenis, tujuan/asal, atau dicatat oleh..."
              value={searchQuery}
              onChange={handleSearchChange}
              aria-label="Cari riwayat pergerakan stok"
            />
          </div>

          <span className="activity-total-badge">
            {totalItems} Data Ditemukan
          </span>
        </div>

        <div className="activity-table-wrapper">
          <table className="activity-table owner-history-table">
            <thead>
              <tr>
                <th scope="col">Produk</th>
                <th scope="col">Jenis</th>
                <th scope="col">Tujuan / Asal</th>
                <th scope="col">Dicatat Oleh</th>
                <th
                  scope="col"
                  aria-sort={
                    sortField === 'updatedAt'
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className="table-sort-btn"
                    onClick={() => handleToggleSort('updatedAt')}
                  >
                    <span>Waktu</span>
                    {renderSortIcon(sortField, sortDirection, 'updatedAt')}
                  </button>
                </th>
                <th
                  scope="col"
                  className="col-quantity"
                  aria-sort={
                    sortField === 'quantity'
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className="table-sort-btn table-sort-btn-right"
                    onClick={() => handleToggleSort('quantity')}
                  >
                    <span>Jumlah</span>
                    {renderSortIcon(sortField, sortDirection, 'quantity')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="activity-empty-state">
                    Memuat riwayat pergerakan stok...
                  </td>
                </tr>
              ) : paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="activity-empty-state">
                    {searchQuery.trim()
                      ? 'Riwayat pergerakan stok tidak ditemukan untuk pencarian tersebut.'
                      : 'Belum ada riwayat pergerakan stok.'}
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item) => {
                  const badgeClass = TYPE_CLASS_MAP[item.recordType] || 'badge-type-adjust';
                  const formattedQty = formatQuantity(item.recordType, item.quantity);
                  const qtyClass = formattedQty.startsWith('+')
                    ? 'qty-positive'
                    : formattedQty.startsWith('-')
                      ? 'qty-negative'
                      : 'qty-neutral';

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="product-cell">
                          <strong className="product-name">{item.name}</strong>
                          <div className="product-meta">
                            <span>Warna: {item.color}</span>
                            <span>Ukuran: {item.size}</span>
                            <span className="product-sku">SKU: {item.sku}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`activity-type-badge ${badgeClass}`}>
                          {item.recordType}
                        </span>
                      </td>
                      <td>{item.sourceOrDestination}</td>
                      <td>{item.fullname}</td>
                      <td className="activity-time">{formatActivityTime(item.updatedAt)}</td>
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

          <nav className="pagination-controls" aria-label="Pagination riwayat pergerakan stok">
            <button
              type="button"
              className="pagination-btn pagination-nav"
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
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
                    className={`pagination-btn ${pageNumber === safePage ? 'is-active' : ''}`}
                    onClick={() => setCurrentPage(pageNumber)}
                    aria-current={pageNumber === safePage ? 'page' : undefined}
                  >
                    {pageNumber}
                  </button>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="pagination-btn pagination-nav"
              onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              aria-label="Halaman berikutnya"
            >
              <span>Next</span>
              <ChevronRight />
            </button>
          </nav>
        </div>
      </section>
    </div>
  );
}

export default OwnerDashboardPage;
