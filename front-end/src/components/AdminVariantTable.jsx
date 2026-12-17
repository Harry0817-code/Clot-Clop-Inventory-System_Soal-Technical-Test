import { useState } from 'react';
import { AlertCircle, Shirt, Pencil, Trash2, Plus, X } from 'lucide-react';

import { addVariantByIdCatalog, editVariantByIdCatalog } from '../utils/network-data';

const CATEGORIES = ['Kaos', 'Kemeja', 'Hoodie', 'Celana'];
const SIZES = ['S', 'M', 'L', 'XL'];

function getTotalStock(variants) {
  return variants.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0);
}

function AdminVariantTable({
  generateSku,
  product,
  onClose,
  onUpdateProduct,
  onAddVariant,
  onUpdateVariant,
  onDeleteVariant,
}) {
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [productForm, setProductForm] = useState({
    name: product?.name || '',
    category: product?.category || 'Kaos',
  });

  const [variantFormMode, setVariantFormMode] = useState(null); // null | 'add' | 'edit'
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [variantForm, setVariantForm] = useState({
    sku: '',
    color: '',
    size: 'M',
    stock: '',
  });
  const [isSavingVariant, setIsSavingVariant] = useState(false);
  // { message, existingVariantId? } dari server, mis. saat warna + ukuran sudah ada (409)
  const [variantFormError, setVariantFormError] = useState(null);

  if (!product) return null;

  const totalStock = getTotalStock(product.variants);

  const handleSaveProduct = (event) => {
    event.preventDefault();
    if (!productForm.name.trim()) return;

    onUpdateProduct?.(product.id, {
      name: productForm.name.trim(),
      category: productForm.category,
    });
    setIsEditingProduct(false);
  };

  const closeVariantForm = () => {
    setVariantFormMode(null);
    setEditingVariantId(null);
    setVariantFormError(null);
  };

  const handleOpenAddVariant = () => {
    setVariantFormError(null);
    setVariantFormMode('add');
    setEditingVariantId(null);
    setVariantForm({
      sku: '',
      color: '',
      size: 'M',
      stock: '',
    });
  };

  const handleOpenEditVariant = (variant) => {
    setVariantFormError(null);
    setVariantFormMode('edit');
    setEditingVariantId(variant.id);
    setVariantForm({
      sku: variant.sku,
      color: variant.color,
      size: variant.size,
      stock: String(variant.stock),
    });
  };

  const handleSaveVariant = async (event) => {
    event.preventDefault();
    if (isSavingVariant) return;
    const trimmedColor = variantForm.color.trim();
    const isEditMode = variantFormMode === 'edit' && editingVariantId;
    const stockNumber = Number(variantForm.stock);

    if (!trimmedColor) return;
    // Stok hanya diisi saat tambah varian (stok awal). Saat edit, stok berubah lewat pergerakan stok.
    if (!isEditMode && (!Number.isInteger(stockNumber) || stockNumber < 0)) return;

    const payload = {
      sku: variantForm.sku.trim().toUpperCase() || generateSku(product.category, trimmedColor, variantForm.size),
      color: trimmedColor,
      size: variantForm.size,
      ...(isEditMode ? {} : { stock: stockNumber }),
    };

    setIsSavingVariant(true);
    setVariantFormError(null);

    try {
      const { error, message, data } = isEditMode
        ? await editVariantByIdCatalog(product.id, editingVariantId, payload)
        : await addVariantByIdCatalog(product.id, payload);

      if (error) {
        setVariantFormError({
          message: message || 'Gagal menyimpan varian. Silakan coba lagi.',
          existingVariantId: data?.existingVariantId,
        });
        return;
      }

      if (isEditMode) {
        onUpdateVariant?.(product.id, editingVariantId, data);
      } else {
        onAddVariant?.(product.id, data.id, data);
      }

      closeVariantForm();
    } catch (err) {
      console.error('Gagal menyimpan varian:', err);
      setVariantFormError({ message: 'Terjadi kesalahan koneksi. Silakan coba lagi.' });
    } finally {
      setIsSavingVariant(false);
    }
  };

  return (
    <div
      className="staff-modal-overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="staff-modal variant-sheet-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="variants-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header Produk */}
        <div className="variant-sheet-header">
          <div className="variant-sheet-product">
            <span className="variant-sheet-icon" aria-hidden="true">
              <Shirt />
            </span>
            <div>
              <h3 id="variants-modal-title" className="variant-sheet-title">
                {product.name}
              </h3>
              <p className="variant-sheet-category">{product.category}</p>
            </div>
          </div>

          <button
            type="button"
            className="staff-modal-close"
            onClick={onClose}
            aria-label="Tutup popup varian"
          >
            <X />
          </button>
        </div>

        {/* Bar Ringkasan & Aksi Produk */}
        <div className="variant-sheet-meta-bar">
          <div className="variant-sheet-counts">
            <span className="variant-count-muted">{product.variants.length} varian</span>
            <strong className="variant-unit-total">{totalStock} unit</strong>
          </div>
        </div>

        {/* Konten Scrollable */}
        <div className="variant-sheet-body">
          {isEditingProduct && (
            <form className="admin-variant-form" onSubmit={handleSaveProduct}>
              <h4 className="admin-variant-form-title">Ubah Produk Katalog</h4>
              <div className="staff-form-row admin-form-row-2">
                <div className="staff-form-field">
                  <label htmlFor="sheet-edit-name">Nama Produk</label>
                  <input
                    id="sheet-edit-name"
                    type="text"
                    value={productForm.name}
                    onChange={(event) =>
                      setProductForm((prev) => ({ ...prev, name: event.target.value }))
                    }
                    required
                  />
                </div>
                <div className="staff-form-field">
                  <label htmlFor="sheet-edit-category">Kategori</label>
                  <select
                    id="sheet-edit-category"
                    value={productForm.category}
                    onChange={(event) =>
                      setProductForm((prev) => ({ ...prev, category: event.target.value }))
                    }
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="staff-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsEditingProduct(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary">
                  Simpan Produk
                </button>
              </div>
            </form>
          )}

          {variantFormMode && (
            <form className="admin-variant-form" onSubmit={handleSaveVariant}>
              <h4 className="admin-variant-form-title">
                {variantFormMode === 'edit' ? 'Edit Varian' : 'Tambah Varian Baru'}
              </h4>

              {variantFormError && (
                <div className="staff-alert is-error" role="alert">
                  <AlertCircle aria-hidden="true" />
                  <span>{variantFormError.message}</span>
                </div>
              )}

              <div className="admin-variant-form-grid">
                <div className="staff-form-field">
                  <label htmlFor="variant-sku">SKU</label>
                  <input
                    id="variant-sku"
                    type="text"
                    placeholder="Otomatis jika dikosongkan"
                    value={variantForm.sku}
                    onChange={(event) =>
                      setVariantForm((prev) => ({ ...prev, sku: event.target.value }))
                    }
                  />
                </div>

                <div className="staff-form-field">
                  <label htmlFor="variant-color">Warna</label>
                  <input
                    id="variant-color"
                    type="text"
                    placeholder="Contoh: Putih"
                    value={variantForm.color}
                    onChange={(event) =>
                      setVariantForm((prev) => ({ ...prev, color: event.target.value }))
                    }
                    required
                  />
                </div>

                <div className="staff-form-field">
                  <label htmlFor="variant-stock">
                    {variantFormMode === 'edit' ? 'Stok Saat Ini' : 'Stok Awal'}
                  </label>
                  <input
                    id="variant-stock"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="15"
                    value={variantForm.stock}
                    onChange={(event) =>
                      setVariantForm((prev) => ({ ...prev, stock: event.target.value }))
                    }
                    readOnly={variantFormMode === 'edit'}
                    className={variantFormMode === 'edit' ? 'input-readonly' : undefined}
                    required={variantFormMode !== 'edit'}
                  />
                  {variantFormMode === 'edit' && (
                    <p className="staff-form-hint">
                      Stok hanya bisa diubah lewat pencatatan barang masuk, keluar, atau penyesuaian.
                    </p>
                  )}
                </div>
              </div>

              <div className="staff-form-field">
                <span className="admin-field-label">Ukuran</span>
                <div className="size-selector-group" role="group" aria-label="Pilih ukuran varian">
                  {SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`size-option-btn ${variantForm.size === size ? 'is-active' : ''}`}
                      onClick={() => setVariantForm((prev) => ({ ...prev, size }))}
                      aria-pressed={variantForm.size === size}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="staff-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeVariantForm}
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary" disabled={isSavingVariant}>
                  {isSavingVariant
                    ? 'Menyimpan...'
                    : variantFormMode === 'edit' ? 'Simpan Varian' : 'Tambah Varian'}
                </button>
              </div>
            </form>
          )}

          {/* Tabel Varian */}
          <div className="variant-sheet-table-wrapper">
            <table className="variant-sheet-table">
              <thead>
                <tr>
                  <th scope="col">SKU</th>
                  <th scope="col">WARNA</th>
                  <th scope="col">UKURAN</th>
                  <th scope="col" className="col-stock-right">STOK</th>
                  <th scope="col" className="col-variant-actions" aria-label="Aksi varian" />
                </tr>
              </thead>
              <tbody>
                {product.variants.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="admin-empty-state">
                      Belum ada varian pada produk ini. Klik &quot;+ Tambah varian&quot; di bawah.
                    </td>
                  </tr>
                ) : (
                  product.variants.map((variant) => (
                    <tr
                      key={variant.id}
                      className={variant.id === variantFormError?.existingVariantId ? 'variant-row-duplicate' : undefined}
                    >
                      <td className="variant-sku-cell">{variant.sku}</td>
                      <td>{variant.color}</td>
                      <td>
                        <span className="variant-size-chip">{variant.size}</span>
                      </td>
                      <td className="col-stock-right">
                        <strong className="variant-stock-num">{variant.stock}</strong>{' '}
                        <span className="variant-stock-unit">unit</span>
                      </td>
                      <td className="col-variant-actions">
                        <div className="variant-row-icon-actions">
                          <button
                            type="button"
                            className="btn-variant-icon btn-variant-edit"
                            onClick={() => handleOpenEditVariant(variant)}
                            aria-label={`Edit varian ${variant.sku}`}
                            title="Edit varian"
                          >
                            <Pencil aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn-variant-icon btn-variant-delete"
                            onClick={() => onDeleteVariant?.(product.id, variant.id)}
                            aria-label={`Hapus varian ${variant.sku}`}
                            title="Hapus varian"
                          >
                            <Trash2 aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Tombol Tambah Varian Full-Width di Bawah */}
          <button
            type="button"
            className="btn-add-variant-full"
            onClick={handleOpenAddVariant}
          >
            <Plus aria-hidden="true" />
            <span>Tambah varian</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminVariantTable;
