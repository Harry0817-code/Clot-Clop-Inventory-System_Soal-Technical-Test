import { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';

import {
  getListSampleProduct,
  addInventoryRecord,
  getAllActivityInventoryRecord,
} from '../utils/network-data';
import {
  RECORD_TYPES,
  DISTRIBUTION_CHANNELS,
  RETURN_SOURCES,
  DECREASING_TYPES,
} from '../utils/stockMovement';
import StaffQuickActions from '../components/StaffQuickActions';
import StaffActivityTable from '../components/StaffActivityTable';

const ACTION_CONFIG = {
  masuk: {
    title: 'Catat Barang Masuk',
    defaultType: RECORD_TYPES.PRODUCTION,
    typeOptions: [RECORD_TYPES.PRODUCTION, RECORD_TYPES.RETURN],
  },
  keluar: {
    title: 'Catat Barang Keluar',
    defaultType: RECORD_TYPES.DISTRIBUTION,
    typeOptions: [],
  },
  penyesuaian: {
    title: 'Catat Barang Rusak / Penyesuaian Stok',
    defaultType: RECORD_TYPES.DAMAGED,
    typeOptions: [RECORD_TYPES.DAMAGED, RECORD_TYPES.ADJUSTMENT],
  },
};

// Field sumber/tujuan per jenis. null = tidak perlu diisi (backend memakai "Gudang").
const LOCATION_CONFIG = {
  [RECORD_TYPES.PRODUCTION]: {
    kind: 'text',
    label: 'Asal Barang',
    placeholder: 'Contoh: Workshop Clot-Clop',
    defaultValue: 'Workshop',
  },
  [RECORD_TYPES.RETURN]: {
    kind: 'select',
    label: 'Sumber Retur',
    options: RETURN_SOURCES,
  },
  [RECORD_TYPES.DISTRIBUTION]: {
    kind: 'select',
    label: 'Tujuan Distribusi',
    options: DISTRIBUTION_CHANNELS,
  },
  [RECORD_TYPES.DAMAGED]: null,
  [RECORD_TYPES.ADJUSTMENT]: null,
};

const REASON_CONFIG = {
  [RECORD_TYPES.PRODUCTION]: {
    label: 'Catatan (opsional)',
    placeholder: 'Contoh: Batch produksi Desember',
    required: false,
  },
  [RECORD_TYPES.RETURN]: {
    label: 'Catatan (opsional)',
    placeholder: 'Contoh: Retur reseller Bandung, ukuran tidak sesuai',
    required: false,
  },
  [RECORD_TYPES.DISTRIBUTION]: {
    label: 'Keterangan (opsional)',
    placeholder: 'Contoh: Outlet Grand Indonesia / Order #1234',
    required: false,
  },
  [RECORD_TYPES.DAMAGED]: {
    label: 'Alasan',
    placeholder: 'Contoh: Jahitan lepas, noda tinta',
    required: true,
  },
  [RECORD_TYPES.ADJUSTMENT]: {
    label: 'Alasan',
    placeholder: 'Contoh: Selisih hasil stock opname 17/12',
    required: true,
  },
};

function createInitialFormState(actionType) {
  const config = ACTION_CONFIG[actionType] || ACTION_CONFIG.masuk;
  return {
    productId: '',
    type: config.defaultType,
    sourceOrDestination: LOCATION_CONFIG[config.defaultType]?.defaultValue || '',
    quantity: '',
    adjustmentDirection: 'minus',
    reason: '',
  };
}

function makeUniqueId(candidate, seenIds, fallbackIndex) {
  const raw =
    candidate !== undefined && candidate !== null && candidate !== ''
      ? String(candidate)
      : `item-${fallbackIndex}`;

  if (!seenIds.has(raw)) {
    seenIds.add(raw);
    return raw;
  }

  const unique = `${raw}-${fallbackIndex}`;
  seenIds.add(unique);
  return unique;
}

function normalizeProductList(rawData) {
  const items = Array.isArray(rawData)
    ? rawData
    : rawData?.products || rawData?.data || [];

  const seenIds = new Set();
  const normalized = [];

  items.forEach((item, index) => {
    if (Array.isArray(item.variants)) {
      item.variants.forEach((variant, variantIndex) => {
        const uniqueId = makeUniqueId(
          variant.id ?? variant.variantId ?? variant.variant_id ?? variant.sku,
          seenIds,
          `${index}-${variantIndex}`
        );
        normalized.push({
          id: uniqueId,
          catalogId: item.id ?? null,
          variantId: variant.id ?? variant.variantId ?? variant.variant_id ?? null,
          productName: item.productName || item.name || variant.productName || '-',
          color: variant.color || '-',
          size: variant.size || '-',
          sku: variant.sku || '-',
          stock: Number(variant.stock) || 0,
        });
      });
    } else {
      const uniqueId = makeUniqueId(
        item.variantId ?? item.variant_id ?? item.id_variant ?? item.sku ?? item.id,
        seenIds,
        index
      );
      normalized.push({
        id: uniqueId,
        catalogId: item.catalogId ?? item.catalog_id ?? item.id ?? null,
        variantId: item.variantId ?? item.variant_id ?? item.id_variant ?? item.id ?? null,
        productName: item.productName || item.name || '-',
        color: item.color || '-',
        size: item.size || '-',
        sku: item.sku || '-',
        stock: Number(item.stock) || 0,
      });
    }
  });

  return normalized;
}

function normalizeActivityList(rawData) {
  const items = Array.isArray(rawData) ? rawData : [];
  const seenIds = new Set();

  return items.map((item, index) => ({
    id: makeUniqueId(item.id, seenIds, index),
    productName: item.name || '-',
    color: item.color || '-',
    size: item.size || '-',
    sku: item.sku || '-',
    type: item.record_type || '-',
    sourceOrDestination: item.source_or_destination || '-',
    reason: item.reason || '',
    recordedAt: item.created_at || '',
    quantity: Number(item.quantity) || 0,
    stockAfter: item.stock_after,
  }));
}

function StaffDashboardPage() {
  const [products, setProducts] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [activities, setActivities] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeModal, setActiveModal] = useState(null);
  const [formData, setFormData] = useState(() => createInitialFormState('masuk'));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [notification, setNotification] = useState(null);

  const loadProducts = async () => {
    const productResult = await getListSampleProduct();
    if (!productResult?.error && productResult?.data) {
      setProducts(normalizeProductList(productResult.data));
    }
  };

  const loadActivities = async () => {
    const activityResult = await getAllActivityInventoryRecord();
    if (!activityResult?.error && activityResult?.data) {
      setActivities(normalizeActivityList(activityResult.data));
    }
  };

  useEffect(() => {
    let isCancelled = false;

    const fetchDashboardData = async () => {
      setIsLoadingProducts(true);
      try {
        const [activityResult, productResult] = await Promise.all([
          getAllActivityInventoryRecord(),
          getListSampleProduct(),
        ]);

        if (isCancelled) return;

        if (!activityResult?.error && activityResult?.data) {
          setActivities(normalizeActivityList(activityResult.data));
        }

        if (!productResult?.error && productResult?.data) {
          setProducts(normalizeProductList(productResult.data));
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Gagal memuat data dashboard staff:', err);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingProducts(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleOpenActionModal = (actionType) => {
    setFormData(createInitialFormState(actionType));
    setFormError('');
    setActiveModal(actionType);
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setActiveModal(null);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormError('');
    setFormData((prev) => {
      // Ganti jenis -> sumber/tujuan dikembalikan ke default jenis baru
      if (name === 'type') {
        return {
          ...prev,
          type: value,
          sourceOrDestination: LOCATION_CONFIG[value]?.defaultValue || '',
        };
      }
      return { ...prev, [name]: value };
    });
  };

  const recordType = formData.type;
  const locationConfig = LOCATION_CONFIG[recordType];
  const reasonConfig = REASON_CONFIG[recordType];
  const isAdjustment = recordType === RECORD_TYPES.ADJUSTMENT;

  const selectedProduct = products.find((item) => String(item.id) === String(formData.productId)) || null;
  const numericQuantity = Number(formData.quantity);
  const isDecreasing =
    DECREASING_TYPES.includes(recordType) ||
    (isAdjustment && formData.adjustmentDirection === 'minus');

  // Hanya petunjuk UX. Penolakan sebenarnya dilakukan backend di dalam transaksi.
  const isOutboundExceeded =
    isDecreasing &&
    selectedProduct !== null &&
    formData.quantity !== '' &&
    numericQuantity > selectedProduct.stock;

  const handleSubmitRecord = async (event) => {
    event.preventDefault();
    if (isSubmitting) return; // cegah double submit

    if (!selectedProduct) {
      setFormError('Pilih produk & varian terlebih dahulu.');
      return;
    }
    if (!Number.isInteger(numericQuantity) || numericQuantity <= 0) {
      setFormError('Jumlah harus berupa bilangan bulat lebih dari 0.');
      return;
    }
    if (isOutboundExceeded) return;

    const quantity = isAdjustment && formData.adjustmentDirection === 'minus'
      ? -numericQuantity
      : numericQuantity;

    const payload = {
      variantId: selectedProduct.variantId,
      recordType,
      quantity,
      sourceOrDestination: locationConfig ? formData.sourceOrDestination.trim() : '',
      reason: formData.reason.trim(),
    };

    setIsSubmitting(true);
    setFormError('');

    try {
      const { error, message, data } = await addInventoryRecord(payload);

      if (error) {
        setFormError(message || 'Gagal menyimpan pencatatan. Silakan coba lagi.');
        // Stok di layar mungkin sudah usang (diubah staf lain): sinkronkan ulang
        await loadProducts();
        return;
      }

      // Stok baru selalu diambil dari hasil transaksi di backend
      setProducts((prev) =>
        prev.map((item) =>
          item.variantId === selectedProduct.variantId
            ? { ...item, stock: data.stockAfter }
            : item
        )
      );
      await loadActivities();

      setCurrentPage(1);
      setActiveModal(null);
      setNotification({
        type: 'success',
        message: `${message}. Stok ${selectedProduct.productName} ${selectedProduct.color} (${selectedProduct.size}) sekarang ${data.stockAfter} pcs.`,
      });
    } catch (err) {
      console.error('Gagal menyimpan pencatatan:', err);
      setFormError('Terjadi kesalahan koneksi saat menyimpan pencatatan. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalConfig = activeModal ? ACTION_CONFIG[activeModal] : null;

  return (
    <div className="staff-dashboard">
      {notification && (
        <div
          className={`staff-alert ${notification.type === 'success' ? 'is-success' : 'is-error'}`}
          role="status"
        >
          {notification.type === 'success' ? <CheckCircle2 aria-hidden="true" /> : <AlertCircle aria-hidden="true" />}
          <span>{notification.message}</span>
          <button
            type="button"
            className="staff-alert-dismiss"
            onClick={() => setNotification(null)}
            aria-label="Tutup notifikasi"
          >
            <X />
          </button>
        </div>
      )}

      <StaffQuickActions
        onSelectAction={handleOpenActionModal}
      />

      <StaffActivityTable
        activities={activities}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
      />

      {modalConfig && (
        <div className="staff-modal-overlay" role="presentation" onClick={handleCloseModal}>
          <div
            className="staff-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="staff-modal-header">
              <h3 id="staff-modal-title">{modalConfig.title}</h3>
              <button
                type="button"
                className="staff-modal-close"
                onClick={handleCloseModal}
                aria-label="Tutup form pencatatan"
              >
                <X />
              </button>
            </div>

            <form className="staff-modal-form" onSubmit={handleSubmitRecord}>
              {formError && (
                <div className="staff-alert is-error" role="alert">
                  <AlertCircle aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {modalConfig.typeOptions.length > 0 ? (
                <div className="staff-form-field">
                  <label htmlFor="type">Jenis</label>
                  <select
                    id="type"
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                  >
                    {modalConfig.typeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="staff-form-field">
                  <label htmlFor="fixed-type">Jenis</label>
                  <input
                    id="fixed-type"
                    type="text"
                    value={formData.type}
                    readOnly
                    className="input-readonly"
                  />
                </div>
              )}

              <div className="staff-form-field">
                <label htmlFor="productId">Produk &amp; Varian</label>
                <select
                  id="productId"
                  name="productId"
                  value={formData.productId}
                  onChange={handleInputChange}
                  disabled={isLoadingProducts}
                  required
                >
                  <option value="">
                    {isLoadingProducts
                      ? '-- Memuat Produk & Varian... --'
                      : '-- Pilih Produk & Varian --'}
                  </option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.productName} - {product.color} (Ukuran {product.size}) — Sisa stok: {product.stock}
                    </option>
                  ))}
                </select>
              </div>

              <div className="staff-form-row staff-form-row-2">
                {locationConfig?.kind === 'select' && (
                  <div className="staff-form-field">
                    <label htmlFor="sourceOrDestination">{locationConfig.label}</label>
                    <select
                      id="sourceOrDestination"
                      name="sourceOrDestination"
                      value={formData.sourceOrDestination}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">-- Pilih --</option>
                      {locationConfig.options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                )}

                {locationConfig?.kind === 'text' && (
                  <div className="staff-form-field">
                    <label htmlFor="sourceOrDestination">{locationConfig.label}</label>
                    <input
                      id="sourceOrDestination"
                      name="sourceOrDestination"
                      type="text"
                      placeholder={locationConfig.placeholder}
                      value={formData.sourceOrDestination}
                      onChange={handleInputChange}
                    />
                  </div>
                )}

                {isAdjustment && (
                  <div className="staff-form-field">
                    <label htmlFor="adjustmentDirection">Arah Penyesuaian</label>
                    <select
                      id="adjustmentDirection"
                      name="adjustmentDirection"
                      value={formData.adjustmentDirection}
                      onChange={handleInputChange}
                    >
                      <option value="minus">Kurangi stok (−)</option>
                      <option value="plus">Tambah stok (+)</option>
                    </select>
                  </div>
                )}

                <div className="staff-form-field">
                  <label htmlFor="quantity">Jumlah (pcs)</label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="10"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className={isOutboundExceeded ? 'input-error' : undefined}
                    aria-invalid={isOutboundExceeded || undefined}
                    required
                  />
                  {isOutboundExceeded && (
                    <p className="staff-field-error" role="alert">
                      Jumlah melebihi sisa stok yang tersedia ({selectedProduct.stock} pcs).
                    </p>
                  )}
                </div>
              </div>

              <div className="staff-form-field">
                <label htmlFor="reason">{reasonConfig.label}</label>
                <textarea
                  id="reason"
                  name="reason"
                  placeholder={reasonConfig.placeholder}
                  value={formData.reason}
                  onChange={handleInputChange}
                  required={reasonConfig.required}
                  minLength={reasonConfig.required ? 3 : undefined}
                  maxLength={500}
                />
                {reasonConfig.required && (
                  <p className="staff-form-hint">Wajib diisi agar selisih stok punya alasan yang jelas.</p>
                )}
              </div>

              <div className="staff-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleCloseModal}
                  disabled={isSubmitting}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isOutboundExceeded || isSubmitting}
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Pencatatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StaffDashboardPage;
