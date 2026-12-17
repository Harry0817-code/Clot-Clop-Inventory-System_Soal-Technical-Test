// Harus sama dengan back-end/src/constants/stockMovement.js.
// Validasi sebenarnya tetap di backend; nilai di sini hanya untuk form & tampilan.

export const RECORD_TYPES = {
  PRODUCTION: 'Produksi',
  RETURN: 'Retur',
  DISTRIBUTION: 'Distribusi',
  DAMAGED: 'Barang Rusak',
  ADJUSTMENT: 'Penyesuaian Stok',
};

export const DISTRIBUTION_CHANNELS = ['Toko Offline', 'Marketplace', 'Reseller'];
export const RETURN_SOURCES = ['Toko Offline', 'Reseller'];

// Jenis yang selalu mengurangi stok
export const DECREASING_TYPES = [RECORD_TYPES.DISTRIBUTION, RECORD_TYPES.DAMAGED];

export const TYPE_BADGE_CLASS = {
  [RECORD_TYPES.PRODUCTION]: 'badge-type-in',
  [RECORD_TYPES.RETURN]: 'badge-type-in',
  [RECORD_TYPES.DISTRIBUTION]: 'badge-type-out',
  [RECORD_TYPES.DAMAGED]: 'badge-type-damaged',
  [RECORD_TYPES.ADJUSTMENT]: 'badge-type-adjust',
};

// quantity dari backend sudah bertanda: + masuk, - keluar
export function formatSignedQuantity(quantity) {
  const numericQty = Number(quantity) || 0;
  return numericQty > 0 ? `+${numericQty}` : `${numericQty}`;
}

export function getQuantityClass(quantity) {
  const numericQty = Number(quantity) || 0;
  if (numericQty > 0) return 'qty-positive';
  if (numericQty < 0) return 'qty-negative';
  return 'qty-neutral';
}
