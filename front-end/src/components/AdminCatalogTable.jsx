import { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, X } from 'lucide-react';

import { deleteProductById } from '../utils/network-data';

const CATEGORIES = ['Kaos', 'Kemeja', 'Hoodie', 'Celana'];

function getTotalStock(product) {
  return product.variants?.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
}

function getUniqueColors(product) {
  return [...new Set(product.variants?.map((variant) => variant.color))];
}

function AdminCatalogTable({ catalog = [], onOpenVariants, onDeleteProduct }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [deletingProduct, setDeletingProduct] = useState(null);

  const filteredCatalog = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return catalog.filter((product) => {
      const matchesCategoryDropdown =
        categoryFilter === 'Semua' || product.category === categoryFilter;

      if (!matchesCategoryDropdown) return false;
      if (!query) return true;

      const matchesName = product.name.toLowerCase().includes(query);
      const matchesCategoryText = product.category.toLowerCase().includes(query);
      const matchesColor = product.variants.some((variant) =>
        variant.color.toLowerCase().includes(query)
      );

      return matchesName || matchesCategoryText || matchesColor;
    });
  }, [catalog, searchQuery, categoryFilter]);

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    const { error } = await deleteProductById(deletingProduct.id);
    if (error) {
      console.error('Gagal menghapus produk:', error);
      return;
    }
    
    onDeleteProduct?.(deletingProduct.id);
    setDeletingProduct(null);
  };

  return (
    <>
      <section className="admin-catalog-section" aria-labelledby="admin-catalog-heading">
        <div className="admin-catalog-header">
          <div>
            <h2 id="admin-catalog-heading">Katalog Produk</h2>
            <p className="admin-catalog-subtitle">
              Klik baris produk atau tombol Edit untuk mengelola varian ukuran &amp; warna.
            </p>
          </div>

          <div className="admin-filter-group">
            <div className="admin-search-box">
              <Search aria-hidden="true" />
              <input
                type="text"
                placeholder="Cari nama produk, warna, atau kategori..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label="Cari nama produk, warna, atau kategori"
              />
            </div>

            <select
              className="admin-category-filter"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter kategori produk"
            >
              <option value="Semua">Semua Kategori</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-catalog-table">
            <thead>
              <tr>
                <th scope="col">Nama Produk</th>
                <th scope="col">Kategori</th>
                <th scope="col">Varian</th>
                <th scope="col">Stok Tersedia</th>
                <th scope="col" className="col-actions">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredCatalog.length === 0 ? (
                <tr>
                  <td colSpan={5} className="admin-empty-state">
                    Produk tidak ditemukan untuk filter pencarian saat ini.
                  </td>
                </tr>
              ) : (
                filteredCatalog.map((product) => {
                  const totalStock = getTotalStock(product);
                  const colors = getUniqueColors(product);

                  return (
                    <tr
                      key={product.id}
                      className="admin-catalog-row"
                      onClick={() => onOpenVariants?.(product.id)}
                    >
                      <td>
                        <strong className="admin-product-name">{product.name}</strong>
                      </td>
                      <td>
                        <span className="admin-category-badge">{product.category}</span>
                      </td>
                      <td>
                        <div className="admin-variant-summary">
                          <span className="variant-count-pill">
                            {product.variants?.length} Varian
                          </span>
                          {colors.length > 0 && (
                            <span className="variant-colors-text">
                              {colors.join(', ')}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="admin-stock-value">{totalStock} pcs</span>
                      </td>
                      <td className="col-actions">
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="btn-table-action btn-edit"
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpenVariants?.(product.id);
                            }}
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="btn-table-action btn-delete"
                            onClick={(event) => {
                              event.stopPropagation();
                              setDeletingProduct(product);
                            }}
                            aria-label={`Hapus ${product.name}`}
                          >
                            <Trash2 aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {deletingProduct && (
        <div
          className="staff-modal-overlay"
          role="presentation"
          onClick={() => setDeletingProduct(null)}
        >
          <div
            className="staff-modal admin-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="staff-modal-header">
              <h3 id="delete-product-modal-title">Hapus Produk Katalog</h3>
              <button
                type="button"
                className="staff-modal-close"
                onClick={() => setDeletingProduct(null)}
                aria-label="Tutup konfirmasi hapus"
              >
                <X />
              </button>
            </div>

            <div className="staff-modal-form">
              <p className="admin-confirm-text">
                Apakah Anda yakin ingin menghapus <strong>{deletingProduct.name}</strong> ({deletingProduct.category}) beserta seluruh variannya dari katalog?
              </p>

              <div className="staff-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setDeletingProduct(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={handleConfirmDelete}
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AdminCatalogTable;
