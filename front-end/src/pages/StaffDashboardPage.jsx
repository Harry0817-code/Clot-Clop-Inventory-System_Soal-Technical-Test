import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { getListSampleProduct, updateInventoryRecord } from '../utils/network-data';
import StaffQuickActions from '../components/StaffQuickActions';
import StaffActivityTable from '../components/StaffActivityTable';

const SAMPLE_PRODUCTS = [
  { id: 'prod-1', productName: 'Kaos Polos Cotton Combed 30s', color: 'Hitam', size: 'L', sku: 'CC-TSH-BLK-L', stock: 45 },
  { id: 'prod-2', productName: 'Kemeja Flanel Kotak Kasual', color: 'Merah Marun', size: 'M', sku: 'CC-SHRT-MRN-M', stock: 28 },
  { id: 'prod-3', productName: 'Hoodie Fleece Oversize', color: 'Abu Misty', size: 'XL', sku: 'CC-HOD-GRY-XL', stock: 12 },
  { id: 'prod-4', productName: 'Celana Chino Slim Fit', color: 'Khaki', size: '32', sku: 'CC-CHN-KHK-32', stock: 34 },
  { id: 'prod-5', productName: 'Jaket Denim Classic', color: 'Biru Indigo', size: 'L', sku: 'CC-JKT-IND-L', stock: 19 },
  { id: 'prod-6', productName: 'Polo Shirt Pique Premium', color: 'Putih', size: 'M', sku: 'CC-PLO-WHT-M', stock: 52 },
  { id: 'prod-7', productName: 'Sweatshirt Crewneck Basic', color: 'Navy', size: 'S', sku: 'CC-CRW-NVY-S', stock: 8 },
  { id: 'prod-8', productName: 'Kemeja Linen Lengan Pendek', color: 'Sage Green', size: 'L', sku: 'CC-LNN-SGE-L', stock: 25 },
];

const SAMPLE_RECORDS = [
  { type: 'Produksi', sourceOrDestination: 'Konveksi Bandung Jaya', recordedBy: 'Rina Kusuma', quantity: 40 },
  { type: 'Distribusi', sourceOrDestination: 'Outlet Grand Indonesia', recordedBy: 'Budi Santoso', quantity: 15 },
  { type: 'Retur', sourceOrDestination: 'Outlet Senayan City', recordedBy: 'Rina Kusuma', quantity: 6 },
  { type: 'Barang Rusak', sourceOrDestination: 'Gudang Retur Rak B2', recordedBy: 'Dedi Pratama', quantity: 3 },
  { type: 'Distribusi', sourceOrDestination: 'Pengiriman E-Commerce', recordedBy: 'Sari Melati', quantity: 22 },
  { type: 'Penyesuaian Stok', sourceOrDestination: 'Stock Opname Gudang Utama', recordedBy: 'Dedi Pratama', quantity: -2 },
  { type: 'Produksi', sourceOrDestination: 'Garment Mitra Sejahtera', recordedBy: 'Budi Santoso', quantity: 50 },
  { type: 'Distribusi', sourceOrDestination: 'Outlet Mall Kelapa Gading', recordedBy: 'Sari Melati', quantity: 18 },
];

const INITIAL_ACTIVITIES = Array.from({ length: 64 }, (_, index) => {
  const product = SAMPLE_PRODUCTS[index % SAMPLE_PRODUCTS.length];
  const record = SAMPLE_RECORDS[index % SAMPLE_RECORDS.length];
  const baseTime = new Date('2026-12-16T03:30:00+07:00').getTime();
  const recordedAt = new Date(baseTime - index * 47 * 60 * 1000).toISOString();

  return {
    id: `act-${64 - index}`,
    productName: product.productName,
    color: product.color,
    size: product.size,
    sku: product.sku,
    ...record,
    recordedAt,
  };
});

const ACTION_CONFIG = {
  masuk: {
    title: 'Catat Barang Masuk',
    defaultType: 'Produksi',
    locationLabel: 'Asal Barang',
    locationPlaceholder: 'Contoh: Konveksi Bandung Jaya / Retur Outlet',
    typeOptions: ['Produksi', 'Retur'],
  },
  keluar: {
    title: 'Catat Barang Keluar',
    defaultType: 'Distribusi',
    locationLabel: 'Tujuan Barang',
    locationPlaceholder: 'Contoh: Outlet Grand Indonesia',
    typeOptions: [],
  },
  penyesuaian: {
    title: 'Catat Barang Rusak / Penyesuaian Stok',
    defaultType: 'Barang Rusak',
    locationLabel: 'Lokasi / Keterangan',
    locationPlaceholder: 'Contoh: Gudang Retur Rak B2 / Stock Opname',
    typeOptions: ['Barang Rusak', 'Penyesuaian Stok'],
  },
};

function createInitialFormState(actionType) {
  const config = ACTION_CONFIG[actionType] || ACTION_CONFIG.masuk;
  return {
    productId: '',
    type: config.defaultType,
    sourceOrDestination: '',
    quantity: '',
  };
}

function getStockDelta(type, quantity) {
  if (type === 'Produksi' || type === 'Retur') return Math.abs(quantity);
  if (type === 'Distribusi' || type === 'Barang Rusak') return -Math.abs(quantity);
  return quantity;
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

function StaffDashboardPage({
  // userLogin = 'Staff Gudang',
  initialProducts = [],
  initialActivities = INITIAL_ACTIVITIES,
}) {
  const [products, setProducts] = useState(initialProducts);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [activities, setActivities] = useState(initialActivities);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeModal, setActiveModal] = useState(null);
  const [formData, setFormData] = useState(() => createInitialFormState('masuk'));
  const { user: userLogin } = useAuth();


  useEffect(() => {
    let isCancelled = false;

    const fetchProducts = async () => {
      setIsLoadingProducts(true);
      try {
        const { error, data } = await getListSampleProduct();
        if (isCancelled) return;

        if (!error && data) {
          setProducts(normalizeProductList(data));
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Gagal memuat daftar produk:', err);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingProducts(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleOpenActionModal = (actionType) => {
    setFormData(createInitialFormState(actionType));
    setActiveModal(actionType);
  };

  const handleCloseModal = () => {
    setActiveModal(null);
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const selectedProduct = products.find((item) => String(item.id) === String(formData.productId)) || null;
  const numericQuantity = Number(formData.quantity);
  const isOutboundExceeded =
    activeModal === 'keluar' &&
    selectedProduct !== null &&
    formData.quantity !== '' &&
    numericQuantity > selectedProduct.stock;

  const handleSubmitRecord = async (event) => {
    event.preventDefault();
    if (!selectedProduct || !numericQuantity) return;
    if (isOutboundExceeded) return;

    const recordType = activeModal === 'keluar' ? 'Distribusi' : formData.type;
    const stockDelta = getStockDelta(recordType, numericQuantity);

    const newActivity = {
      id: `act-${Date.now()}`,
      productName: selectedProduct.productName,
      color: selectedProduct.color,
      size: selectedProduct.size,
      sku: selectedProduct.sku,
      type: recordType,
      sourceOrDestination: formData.sourceOrDestination.trim(),
      recordedBy: userLogin?.id,
      recordedAt: new Date().toISOString(),
      quantity: numericQuantity,
    };

    const updatedProducts = products.map((item) =>
      String(item.id) === String(selectedProduct.id)
        ? { ...item, stock: Math.max(0, item.stock + stockDelta) }
        : item
    );

    const findCalculatedProduct = updatedProducts.find((item) => String(item.id) === String(selectedProduct.id));

    console.log('idVariant:', selectedProduct.variantId, 'type:', recordType, 'asal/destination:', formData.sourceOrDestination.trim(),
      'updated stock:', findCalculatedProduct?.stock);

    try {
      const { error } = await updateInventoryRecord({
        variantId: selectedProduct.variantId,
        recordType,
        sourceOrDestination: formData.sourceOrDestination.trim(),
        updatedStock: findCalculatedProduct?.stock,
      });

      if (error) {
        alert('Gagal menyimpan pencatatan. Silakan coba lagi.');
        return;
      }
    } catch (err) {
      console.error('Gagal menyimpan pencatatan:', err);
      alert('Terjadi kesalahan saat menyimpan pencatatan. Silakan coba lagi.');
      return;
    }

    setProducts((prev) =>
      prev.map((item) =>
        String(item.id) === String(selectedProduct.id)
          ? { ...item, stock: Math.max(0, item.stock + stockDelta) }
          : item
      )
    );
    setActivities((prev) => [newActivity, ...prev]);
    setCurrentPage(1);
    setActiveModal(null);
  };

  const modalConfig = activeModal ? ACTION_CONFIG[activeModal] : null;

  return (
    <div className="staff-dashboard">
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
                    value="Distribusi"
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
                <div className="staff-form-field">
                  <label htmlFor="sourceOrDestination">{modalConfig.locationLabel}</label>
                  <input
                    id="sourceOrDestination"
                    name="sourceOrDestination"
                    type="text"
                    placeholder={modalConfig.locationPlaceholder}
                    value={formData.sourceOrDestination}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="staff-form-field">
                  <label htmlFor="quantity">
                    {formData.type === 'Penyesuaian Stok' ? 'Jumlah (+/-)' : 'Jumlah (pcs)'}
                  </label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min={formData.type === 'Penyesuaian Stok' ? undefined : 1}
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

              <div className="staff-modal-actions">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isOutboundExceeded}
                >
                  Simpan Pencatatan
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
