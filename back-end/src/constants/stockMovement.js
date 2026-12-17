// Aturan jenis pergerakan stok. Satu-satunya sumber kebenaran untuk validator dan service.

export const RECORD_TYPES = {
  PRODUCTION: 'Produksi',
  RETURN: 'Retur',
  DISTRIBUTION: 'Distribusi',
  DAMAGED: 'Barang Rusak',
  ADJUSTMENT: 'Penyesuaian Stok',
};

export const RECORD_TYPE_VALUES = Object.values(RECORD_TYPES);

// Arah perubahan stok: +1 menambah, -1 mengurangi, 0 = arah ditentukan tanda quantity dari client
export const STOCK_DIRECTION = {
  [RECORD_TYPES.PRODUCTION]: 1,
  [RECORD_TYPES.RETURN]: 1,
  [RECORD_TYPES.DISTRIBUTION]: -1,
  [RECORD_TYPES.DAMAGED]: -1,
  [RECORD_TYPES.ADJUSTMENT]: 0,
};

export const DISTRIBUTION_CHANNELS = ['Toko Offline', 'Marketplace', 'Reseller'];
export const RETURN_SOURCES = ['Toko Offline', 'Reseller'];

// Sumber / tujuan default bila tidak diisi
export const DEFAULT_LOCATION = {
  [RECORD_TYPES.PRODUCTION]: 'Workshop',
  [RECORD_TYPES.DAMAGED]: 'Gudang',
  [RECORD_TYPES.ADJUSTMENT]: 'Gudang',
};

// Jenis yang wajib menyertakan alasan
export const REASON_REQUIRED_TYPES = [RECORD_TYPES.DAMAGED, RECORD_TYPES.ADJUSTMENT];

// Role yang boleh mencatat pergerakan stok
export const MOVEMENT_ALLOWED_ROLES = ['staff', 'admin'];
