/**
 * Memperkuat integritas transaksi stok:
 * - stok varian tidak boleh minus (CHECK)
 * - riwayat pergerakan stok bersifat append-only: created_at, reason,
 *   stock_before / stock_after, quantity bertanda (+ masuk, - keluar)
 * - record_type dibatasi ke 5 jenis pergerakan
 * - riwayat tidak ikut terhapus saat varian / user dihapus (FK RESTRICT)
 */

const RECORD_TYPES = ['Produksi', 'Retur', 'Distribusi', 'Barang Rusak', 'Penyesuaian Stok'];
const recordTypeList = RECORD_TYPES.map((type) => `'${type}'`).join(', ');

export const up = (pgm) => {
  // 1. Stok varian tidak boleh minus
  pgm.addConstraint('variants', 'variants_stock_non_negative', 'CHECK (stock >= 0)');

  // 2. Kolom waktu: record tidak pernah di-update, jadi namanya created_at
  pgm.renameColumn('inventory_records', 'updated_at', 'created_at');

  // 3. Kolom audit baru
  pgm.addColumns('inventory_records', {
    reason: { type: 'text', notNull: false },
    stock_before: { type: 'integer', notNull: true, default: 0 },
    stock_after: { type: 'integer', notNull: true, default: 0 },
  });

  // 4. Konversi data lama ke quantity bertanda
  pgm.sql(`
    UPDATE inventory_records SET quantity = -ABS(quantity)
    WHERE record_type IN ('Distribusi', 'Barang Rusak')
  `);
  pgm.sql(`
    UPDATE inventory_records SET quantity = ABS(quantity)
    WHERE record_type IN ('Produksi', 'Retur')
  `);

  // 5. Isi stock_before / stock_after data lama: dihitung mundur dari stok varian saat ini
  pgm.sql(`
    WITH calc AS (
      SELECT
        ir.id,
        v.stock - COALESCE(SUM(ir.quantity) OVER (
          PARTITION BY ir.variant_id
          ORDER BY ir.created_at DESC, ir.id DESC
          ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
        ), 0) AS stock_after
      FROM inventory_records ir
      JOIN variants v ON v.id = ir.variant_id
    )
    UPDATE inventory_records ir
    SET stock_after = calc.stock_after,
        stock_before = calc.stock_after - ir.quantity
    FROM calc
    WHERE calc.id = ir.id
  `);

  // Data baru wajib mengisi stock_before / stock_after secara eksplisit
  pgm.alterColumn('inventory_records', 'stock_before', { default: null });
  pgm.alterColumn('inventory_records', 'stock_after', { default: null });

  // 6. Constraint isi riwayat
  pgm.addConstraint('inventory_records', 'inventory_records_quantity_non_zero', 'CHECK (quantity <> 0)');
  pgm.addConstraint(
    'inventory_records',
    'inventory_records_record_type_valid',
    `CHECK (record_type IN (${recordTypeList}))`
  );
  pgm.addConstraint(
    'inventory_records',
    'inventory_records_stock_math',
    'CHECK (stock_after = stock_before + quantity)'
  );

  // 7. Riwayat tidak boleh ikut terhapus
  pgm.dropConstraint('inventory_records', 'inventory_records_variant_id_fkey');
  pgm.dropConstraint('inventory_records', 'inventory_records_recorded_by_fkey');
  pgm.addConstraint('inventory_records', 'inventory_records_variant_id_fkey', {
    foreignKeys: {
      columns: 'variant_id',
      references: 'variants(id)',
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
  });
  pgm.addConstraint('inventory_records', 'inventory_records_recorded_by_fkey', {
    foreignKeys: {
      columns: 'recorded_by',
      references: 'users(id)',
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
  });

  // 8. Index untuk query riwayat
  pgm.createIndex('inventory_records', [{ name: 'variant_id' }, { name: 'created_at', sort: 'DESC' }], {
    name: 'inventory_records_variant_created_idx',
  });
  pgm.createIndex('inventory_records', [{ name: 'recorded_by' }, { name: 'created_at', sort: 'DESC' }], {
    name: 'inventory_records_recorded_by_created_idx',
  });
};

export const down = (pgm) => {
  pgm.dropIndex('inventory_records', [], { name: 'inventory_records_recorded_by_created_idx' });
  pgm.dropIndex('inventory_records', [], { name: 'inventory_records_variant_created_idx' });

  pgm.dropConstraint('inventory_records', 'inventory_records_recorded_by_fkey');
  pgm.dropConstraint('inventory_records', 'inventory_records_variant_id_fkey');
  pgm.addConstraint('inventory_records', 'inventory_records_variant_id_fkey', {
    foreignKeys: {
      columns: 'variant_id',
      references: 'variants(id)',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  });
  pgm.addConstraint('inventory_records', 'inventory_records_recorded_by_fkey', {
    foreignKeys: {
      columns: 'recorded_by',
      references: 'users(id)',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  });

  pgm.dropConstraint('inventory_records', 'inventory_records_stock_math');
  pgm.dropConstraint('inventory_records', 'inventory_records_record_type_valid');
  pgm.dropConstraint('inventory_records', 'inventory_records_quantity_non_zero');

  pgm.sql('UPDATE inventory_records SET quantity = ABS(quantity)');

  pgm.dropColumns('inventory_records', ['reason', 'stock_before', 'stock_after']);
  pgm.renameColumn('inventory_records', 'created_at', 'updated_at');

  pgm.dropConstraint('variants', 'variants_stock_non_negative');
};
