import { Pool } from "pg";
import InvariantError from '../exceptions/InvariantError.js'
import ConflictError from '../exceptions/ConflictError.js';
import { insertStockRecord } from './InventoryRecordService.js';
import { RECORD_TYPES, DEFAULT_LOCATION } from '../constants/stockMovement.js';

// Kode error PostgreSQL: baris masih direferensikan FK (ON DELETE RESTRICT)
const PG_FOREIGN_KEY_VIOLATION = '23503';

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

    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE name = $1', [name]);
    if (isExistingCatalog.rowCount > 0) {
      throw new InvariantError(`Catalog dengan nama ${name} sudah ada`);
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
      throw error;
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
      throw error;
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

    const result = await this._pool.query(
      'UPDATE variants SET sku = $1, color = $2, size = $3 WHERE id = $4 AND catalog_id = $5 RETURNING stock',
      [sku, color, size, idVariant, idCatalog]
    );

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