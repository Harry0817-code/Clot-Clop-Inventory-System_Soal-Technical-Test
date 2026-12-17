import { useState } from 'react';
import { AlertCircle, Boxes, Layers, Plus, X } from 'lucide-react';

const CATEGORIES = ['Kaos', 'Kemeja', 'Hoodie', 'Celana'];
const SIZES = ['S', 'M', 'L', 'XL'];

function createInitialProductForm() {
  return {
    name: '',
    category: 'Kaos',
    color: '',
    size: 'M',
    initialStock: '',
  };
}

function AdminAddProduct({ totalProducts, totalVariants, onAddProduct, onOpenProduct }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(createInitialProductForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // { message, existingCatalogId? } dari server, mis. saat produk/varian sudah ada (409)
  const [formError, setFormError] = useState(null);

  const handleOpenModal = () => {
    setFormData(createInitialProductForm());
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenExistingProduct = () => {
    setIsModalOpen(false);
    onOpenProduct?.(formError.existingCatalogId);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const trimmedName = formData.name.trim();
    const trimmedColor = formData.color.trim();
    const stockNumber = Number(formData.initialStock);

    if (!trimmedName || !trimmedColor || Number.isNaN(stockNumber) || stockNumber < 0) {
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const { error, message, data } = await onAddProduct({
        name: trimmedName,
        category: formData.category,
        color: trimmedColor,
        size: formData.size,
        initialStock: stockNumber,
      });

      if (error) {
        setFormError({
          message: message || 'Gagal menambahkan produk. Silakan coba lagi.',
          existingCatalogId: data?.existingCatalogId,
        });
        return;
      }

      setIsModalOpen(false);
    } catch (err) {
      console.error('Gagal menambahkan produk:', err);
      setFormError({ message: 'Terjadi kesalahan koneksi. Silakan coba lagi.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section className="admin-summary-section" aria-labelledby="admin-dashboard-heading">
        <div className="admin-summary-stats">
          <div className="admin-stat-card">
            <span className="admin-stat-icon" aria-hidden="true">
              <Boxes />
            </span>
            <div className="admin-stat-info">
              <span className="admin-stat-label">Jumlah Produk</span>
              <strong id="admin-dashboard-heading" className="admin-stat-value">
                {totalProducts}
              </strong>
            </div>
          </div>

          <div className="admin-stat-card">
            <span className="admin-stat-icon admin-stat-icon-variant" aria-hidden="true">
              <Layers />
            </span>
            <div className="admin-stat-info">
              <span className="admin-stat-label">Jumlah Varian Ukuran &amp; Warna</span>
              <strong className="admin-stat-value">{totalVariants}</strong>
            </div>
          </div>
        </div>

        <div className="admin-summary-action">
          <button
            type="button"
            className="btn-add-product"
            onClick={handleOpenModal}
          >
            <Plus aria-hidden="true" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </section>

      {isModalOpen && (
        <div
          className="staff-modal-overlay"
          role="presentation"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="staff-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-product-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="staff-modal-header">
              <div>
                <h3 id="add-product-modal-title">Tambah Produk</h3>
                <p className="admin-modal-subtitle">
                  Buat produk baru beserta pilihan warna dan ukuran.
                </p>
              </div>
              <button
                type="button"
                className="staff-modal-close"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup popup tambah produk"
              >
                <X />
              </button>
            </div>

            <form className="staff-modal-form" onSubmit={handleSubmit}>
              {formError && (
                <div className="staff-alert is-error" role="alert">
                  <AlertCircle aria-hidden="true" />
                  <div className="staff-alert-body">
                    <span>{formError.message}</span>
                    {formError.existingCatalogId && (
                      <button
                        type="button"
                        className="staff-alert-link"
                        onClick={handleOpenExistingProduct}
                      >
                        Buka produk yang sudah ada
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="staff-form-field">
                <label htmlFor="new-product-name">Nama Produk</label>
                <input
                  id="new-product-name"
                  type="text"
                  placeholder="Contoh: Kaos Oversize Heavyweight"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, name: event.target.value }))
                  }
                  required
                />
              </div>

              <div className="staff-form-row admin-form-row-2">
                <div className="staff-form-field">
                  <label htmlFor="new-product-category">Kategori</label>
                  <select
                    id="new-product-category"
                    value={formData.category}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, category: event.target.value }))
                    }
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="staff-form-field">
                  <label htmlFor="new-product-color">Warna</label>
                  <input
                    id="new-product-color"
                    type="text"
                    placeholder="Contoh: Hitam"
                    value={formData.color}
                    onChange={(event) =>
                      setFormData((prev) => ({ ...prev, color: event.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="staff-form-field">
                <span className="admin-field-label">Ukuran</span>
                <div className="size-selector-group" role="group" aria-label="Pilih ukuran">
                  {SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`size-option-btn ${formData.size === size ? 'is-active' : ''}`}
                      onClick={() => setFormData((prev) => ({ ...prev, size }))}
                      aria-pressed={formData.size === size}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="staff-form-field">
                <label htmlFor="new-product-stock">Stok Awal per Varian</label>
                <input
                  id="new-product-stock"
                  type="number"
                  min={0}
                  placeholder="Contoh: 25"
                  value={formData.initialStock}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, initialStock: event.target.value }))
                  }
                  required
                />
              </div>

              <div className="staff-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Menyimpan...' : 'Tambah ke Katalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default AdminAddProduct;
