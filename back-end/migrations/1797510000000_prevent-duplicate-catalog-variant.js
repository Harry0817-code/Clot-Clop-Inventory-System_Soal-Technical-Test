/**
 * Mencegah data ganda produk & varian (Kebutuhan D).
 *
 * Kriteria "sama":
 * - Produk: nama yang sama setelah dinormalisasi (huruf kecil, tanda baca dianggap spasi,
 *   spasi berlebih dirapikan). "Kaos Basic Hitam", " kaos  basic-hitam " -> "kaos basic hitam".
 * - Varian: produk yang sama + warna ternormalisasi yang sama + ukuran yang sama.
 *
 * Normalisasi disimpan sebagai GENERATED column, jadi selalu dihitung oleh database
 * dan tidak bisa lupa diisi oleh aplikasi. UNIQUE di kolom ini adalah penjaga terakhir
 * (juga terhadap race condition dua request bersamaan).
 *
 * Ekspresi yang sama dipakai di src/constants/catalog.js (NORMALIZE_SQL) untuk pengecekan awal.
 */

const normalize = (column) => `btrim(regexp_replace(lower(${column}), '[^[:alnum:]]+', ' ', 'g'))`;

export const up = (pgm) => {
  // Produk
  pgm.addColumns('catalogs', {
    name_normalized: {
      type: 'varchar(100)',
      notNull: true,
      expressionGenerated: normalize('name'),
    },
  });
  pgm.addConstraint('catalogs', 'catalogs_name_normalized_key', 'UNIQUE (name_normalized)');
  pgm.addConstraint('catalogs', 'catalogs_name_not_blank', "CHECK (name_normalized <> '')");

  // Varian
  pgm.addColumns('variants', {
    color_normalized: {
      type: 'varchar(50)',
      notNull: true,
      expressionGenerated: normalize('color'),
    },
  });
  pgm.addConstraint(
    'variants',
    'variants_catalog_color_size_key',
    'UNIQUE (catalog_id, color_normalized, size)'
  );
  pgm.addConstraint('variants', 'variants_color_not_blank', "CHECK (color_normalized <> '')");
  pgm.addConstraint('variants', 'variants_size_valid', "CHECK (size IN ('S', 'M', 'L', 'XL'))");
};

export const down = (pgm) => {
  pgm.dropConstraint('variants', 'variants_size_valid');
  pgm.dropConstraint('variants', 'variants_color_not_blank');
  pgm.dropConstraint('variants', 'variants_catalog_color_size_key');
  pgm.dropColumns('variants', ['color_normalized']);

  pgm.dropConstraint('catalogs', 'catalogs_name_not_blank');
  pgm.dropConstraint('catalogs', 'catalogs_name_normalized_key');
  pgm.dropColumns('catalogs', ['name_normalized']);
};
