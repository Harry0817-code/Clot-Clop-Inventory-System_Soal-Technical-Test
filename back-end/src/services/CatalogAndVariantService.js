import { Pool } from "pg";
import InvariantError from '../exceptions/InvariantError.js'
import ConflictError from '../exceptions/ConflictError.js';
import { insertStockRecord } from './InventoryRecordService.js';
import { RECORD_TYPES, DEFAULT_LOCATION } from '../constants/stockMovement.js';
import { NORMALIZE_SQL, UNIQUE_CONSTRAINT_MESSAGES } from '../constants/catalog.js';

// Kode error PostgreSQL
const PG_FOREIGN_KEY_VIOLATION = '23503'; // baris masih direferensikan FK (ON DELETE RESTRICT)
const PG_UNIQUE_VIOLATION = '23505';

const describeVariant = ({ color, size }) => `${color} / ${size}`;

export default class CatalogService {
  constructor() {
    this._pool = new Pool();
  }

  // Stok awal varian harus bilangan bulat >= 0
  _parseInitialStock(stock) {
    const initialStock = stock === undefined || stock === null || stock === '' ? 0 : Number(stock);

    if (!Number.isInteger(initialStock) || initialStock < 0) {
      throw new InvariantError('Stok awal harus berupa bilangan bulat dan tidak boleh minus');
    }

    return initialStock;
  }

  // Produk dengan nama yang sama setelah dinormalisasi (lihat constants/catalog.js)
  async _findCatalogByName(db, name) {
    const result = await db.query(
      `SELECT id, name FROM catalogs WHERE name_normalized = ${NORMALIZE_SQL('$1')}`,
      [name]
    );
    return result.rows[0] ?? null;
  }

  // Varian dengan warna (dinormalisasi) + ukuran yang sama pada produk yang sama
  async _findVariantByColorAndSize(db, catalogId, { color, size }, excludeVariantId = null) {
    const result = await db.query(
      `SELECT id, sku, color, size, stock FROM variants
       WHERE catalog_id = $1 AND color_normalized = ${NORMALIZE_SQL('$2')} AND size = $3
         AND ($4::varchar IS NULL OR id <> $4)`,
      [catalogId, color, size, excludeVariantId]
    );
    return result.rows[0] ?? null;
  }

  _duplicateVariantError(productName, existingVariant, catalogId) {
    return new ConflictError(
      `Varian ${describeVariant(existingVariant)} untuk produk "${productName}" sudah ada `
      + `(SKU ${existingVariant.sku}, stok ${existingVariant.stock}). `
      + 'Untuk menambah stok, catat sebagai barang masuk (Produksi), bukan membuat varian baru.',
      { existingCatalogId: catalogId, existingVariantId: existingVariant.id }
    );
  }

  // Penjaga terakhir: dua request bersamaan bisa sama-sama lolos pengecekan awal,
  // tapi hanya satu yang lolos UNIQUE di database. Yang kalah dijawab 409, bukan 500.
  _rethrowAsConflict(error) {
    if (error.code === PG_UNIQUE_VIOLATION && UNIQUE_CONSTRAINT_MESSAGES[error.constraint]) {
      throw new ConflictError(UNIQUE_CONSTRAINT_MESSAGES[error.constraint]);
    }
    throw error;
  }

  // Stok awal > 0 dicatat sebagai pergerakan "Produksi" agar tetap punya riwayat
  async _recordInitialStock(client, { variantId, initialStock, userId }) {
    if (initialStock === 0) return;

    await insertStockRecord(client, {
      variantId,
      userId,
      recordType: RECORD_TYPES.PRODUCTION,
      sourceOrDestination: DEFAULT_LOCATION[RECORD_TYPES.PRODUCTION],
      quantity: initialStock,
      stockBefore: 0,
      stockAfter: initialStock,
      reason: 'Stok awal',
    });
  }

  async addCatalogAndVariant(product, variant, { userId }) {
    const { name, category } = product;
    const { sku, color, size, stock } = variant;
    const initialStock = this._parseInitialStock(stock);

    const existingCatalog = await this._findCatalogByName(this._pool, name);
    if (existingCatalog) {
      const existingVariant = await this._findVariantByColorAndSize(this._pool, existingCatalog.id, variant);
      if (existingVariant) {
        throw this._duplicateVariantError(existingCatalog.name, existingVariant, existingCatalog.id);
      }

      throw new ConflictError(
        `Produk "${existingCatalog.name}" sudah ada. `
        + `Tambahkan varian ${describeVariant(variant)} ke produk tersebut, bukan membuat produk baru.`,
        { existingCatalogId: existingCatalog.id }
      );
    }

    const idCatalog = `cat-${Date.now()}`;
    const idVariant = `var-${Date.now()}`;
    const createdAt = new Date().toISOString();

    // Satu client untuk seluruh transaksi (pool.query bisa memakai koneksi berbeda tiap query)
    const client = await this._pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        'INSERT INTO catalogs (id, name, category, created_at, user_id) VALUES ($1, $2, $3, $4, $5)',
        [idCatalog, name, category, createdAt, userId]
      );

      await client.query(
        'INSERT INTO variants (id, catalog_id, sku, color, size, stock, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [idVariant, idCatalog, sku, color, size, initialStock, createdAt]
      );

      await this._recordInitialStock(client, { variantId: idVariant, initialStock, userId });

      await client.query('COMMIT');

      return {
        catalog: {
          id: idCatalog,
          name,
          category,
          createdAt,
          userId
        },
        variant: {
          id: idVariant,
          catalogId: idCatalog,
          sku,
          color,
          size,
          stock: initialStock,
          createdAt
        }
      };
    } catch (error) {
      await client.query('ROLLBACK');
      this._rethrowAsConflict(error);
    } finally {
      client.release();
    }
  }

  async addVariantByIdCatalog(idCatalog, variant, { userId }) {
    const { sku, color, size, stock } = variant;
    const initialStock = this._parseInitialStock(stock);

    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE id = $1', [idCatalog]);
    if (isExistingCatalog.rowCount === 0) {
      throw new InvariantError(`Catalog dengan ID ${idCatalog} tidak ditemukan`);
    }

    const existingVariant = await this._findVariantByColorAndSize(this._pool, idCatalog, variant);
    if (existingVariant) {
      throw this._duplicateVariantError(isExistingCatalog.rows[0].name, existingVariant, idCatalog);
    }

    const idVariant = `var-${Date.now()}`;
    const createdAt = new Date().toISOString();

    const client = await this._pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        'INSERT INTO variants (id, catalog_id, sku, color, size, stock, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [idVariant, idCatalog, sku, color, size, initialStock, createdAt]
      );

      await this._recordInitialStock(client, { variantId: idVariant, initialStock, userId });

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      this._rethrowAsConflict(error);
    } finally {
      client.release();
    }

    return {
      id: idVariant,
      catalogId: idCatalog,
      sku,
      color,
      size,
      stock: initialStock,
      createdAt
    };
  }

  async getAllCatalogAndVariant() {
    const result = await this._pool.query(
      `SELECT
      ctg.id AS catalog_id,
      ctg.name AS catalog_name,
      ctg.category AS catalog_category,
      ctg.created_at AS catalog_created_at,
      ctg.user_id AS catalog_user_id,

      vrs.id AS variant_id,
      vrs.catalog_id AS variant_catalog_id,
      vrs.sku AS variant_sku,
      vrs.color AS variant_color,
      vrs.size AS variant_size,
      vrs.stock AS variant_stock,
      vrs.created_at AS variant_created_at

    FROM catalogs AS ctg
    INNER JOIN variants AS vrs
      ON vrs.catalog_id = ctg.id`
    );

    const catalogMap = new Map();

    result.rows.forEach(row => {
      const catalogId = row.catalog_id;

      if (!catalogMap.has(catalogId)) {
        catalogMap.set(catalogId, {
          id: catalogId,
          name: row.catalog_name,
          category: row.catalog_category,
          createdAt: row.catalog_created_at,
          userId: row.catalog_user_id,
          variants: []
        });
      }

      catalogMap.get(catalogId).variants.push({
        id: row.variant_id,
        catalogId: row.variant_catalog_id,
        sku: row.variant_sku,
        color: row.variant_color,
        size: row.variant_size,
        stock: row.variant_stock,
        createdAt: row.variant_created_at
      });
    });

    return Array.from(catalogMap.values());
  }

  async getListSampleProduct() {
    const result = await this._pool.query(
      `SELECT
      ctg.id AS catalog_id,
      ctg.name AS catalog_name,

      vrs.id AS variant_id,
      vrs.color AS variant_color,
      vrs.size AS variant_size,
      vrs.sku AS variant_sku,
      vrs.stock AS variant_stock

    FROM catalogs AS ctg
    INNER JOIN variants AS vrs
      ON vrs.catalog_id = ctg.id`
    );

    const sampleProducts = result.rows.map(row => ({
      id: row.catalog_id,
      productName: row.catalog_name,
      color: row.variant_color,
      size: row.variant_size,
      sku: row.variant_sku,
      stock: row.variant_stock,
      variantId: row.variant_id
    }));

    return sampleProducts;
  }

  // Stok TIDAK bisa diubah di sini: stok hanya berubah lewat pergerakan stok (POST /addInventoryRecord)
  async editVariantByIdCatalog(idCatalog, idVariant, updatedVariant, { userId }) {
    const { sku, color, size } = updatedVariant;

    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE id = $1', [idCatalog]);
    if (isExistingCatalog.rowCount === 0) {
      throw new InvariantError(`Catalog dengan ID ${idCatalog} tidak ditemukan`);
    }

    const isExistingVariant = await this._pool.query('SELECT * FROM variants WHERE id = $1 AND catalog_id = $2', [idVariant, idCatalog]);
    if (isExistingVariant.rowCount === 0) {
      throw new InvariantError(`Varian dengan ID ${idVariant} tidak ditemukan untuk Catalog dengan ID ${idCatalog}`);
    }

    const existingVariant = await this._findVariantByColorAndSize(this._pool, idCatalog, { color, size }, idVariant);
    if (existingVariant) {
      throw new ConflictError(
        `Varian ${describeVariant(existingVariant)} sudah ada pada produk ini (SKU ${existingVariant.sku})`,
        { existingCatalogId: idCatalog, existingVariantId: existingVariant.id }
      );
    }

    let result;
    try {
      result = await this._pool.query(
        'UPDATE variants SET sku = $1, color = $2, size = $3 WHERE id = $4 AND catalog_id = $5 RETURNING stock',
        [sku, color, size, idVariant, idCatalog]
      );
    } catch (error) {
      this._rethrowAsConflict(error);
    }

    return {
      id: idVariant,
      catalogId: idCatalog,
      sku,
      color,
      size,
      stock: result.rows[0].stock
    };
  }

  async deleteVariantById(idVariant) {
    const isExistingVariant = await this._pool.query('SELECT * FROM variants WHERE id = $1', [idVariant]);
    if (isExistingVariant.rowCount === 0) {
      throw new InvariantError(`Varian dengan ID ${idVariant} tidak ditemukan`);
    }

    try {
      await this._pool.query('DELETE FROM variants WHERE id = $1', [idVariant]);
    } catch (error) {
      if (error.code === PG_FOREIGN_KEY_VIOLATION) {
        throw new ConflictError('Varian memiliki riwayat stok dan tidak dapat dihapus');
      }
      throw error;
    }
  }

  async deleteCatalogById(idCatalog) {
    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE id = $1', [idCatalog]);
    if (isExistingCatalog.rowCount === 0) {
      throw new InvariantError(`Catalog dengan ID ${idCatalog} tidak ditemukan`);
    }

    try {
      await this._pool.query('DELETE FROM catalogs WHERE id = $1', [idCatalog]);
    } catch (error) {
      if (error.code === PG_FOREIGN_KEY_VIOLATION) {
        throw new ConflictError('Produk memiliki varian dengan riwayat stok dan tidak dapat dihapus');
      }
      throw error;
    }
  }
}