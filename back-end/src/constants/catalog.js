// Aturan katalog produk & varian. Dipakai validator dan service.

export const VARIANT_SIZES = ['S', 'M', 'L', 'XL'];

// Normalisasi untuk mendeteksi data ganda: huruf kecil, tanda baca dianggap spasi, spasi dirapikan.
// HARUS sama dengan ekspresi GENERATED column di migration 1797510000000_prevent-duplicate-catalog-variant.
export const NORMALIZE_SQL = (param) => `btrim(regexp_replace(lower(${param}), '[^[:alnum:]]+', ' ', 'g'))`;

// Nama constraint UNIQUE -> pesan untuk user (dipakai saat INSERT/UPDATE kalah race dengan request lain)
export const UNIQUE_CONSTRAINT_MESSAGES = {
  catalogs_name_normalized_key: 'Produk dengan nama tersebut sudah ada',
  variants_catalog_color_size_key: 'Varian dengan warna dan ukuran tersebut sudah ada pada produk ini',
  variants_sku_key: 'SKU sudah dipakai varian lain',
};
