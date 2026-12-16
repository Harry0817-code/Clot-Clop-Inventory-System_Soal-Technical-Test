import { Pool } from "pg";
import InvariantError from '../exceptions/InvariantError.js'

export default class CatalogService {
  constructor() {
    this._pool = new Pool();
  }

  async addCatalogAndVariant(product, variant, { userId }) {
    const { name, category } = product;
    const { sku, color, size, stock } = variant;

    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE name = $1', [name]);
    if (isExistingCatalog.rowCount > 0) {
      throw new InvariantError(`Catalog dengan nama ${name} sudah ada`);
    }

    const idCatalog = `cat-${Date.now()}`;
    const idVariant = `var-${Date.now()}`;
    const createdAt = new Date().toISOString();

    await this._pool.query('BEGIN');
    try {
      await this._pool.query(
        'INSERT INTO catalogs (id, name, category, created_at, user_id) VALUES ($1, $2, $3, $4, $5)',
        [idCatalog, name, category, createdAt, userId]
      );

      await this._pool.query(
        'INSERT INTO variants (id, catalog_id, sku, color, size, stock, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [idVariant, idCatalog, sku, color, size, stock, createdAt]
      );

      await this._pool.query('COMMIT');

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
          stock,
          createdAt
        }
      };
    } catch (error) {
      await this._pool.query('ROLLBACK');
      throw error;
    }
  }

  async addVariantByIdCatalog(idCatalog, variant, { userId }) {
    const { sku, color, size, stock } = variant;

    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE id = $1', [idCatalog]);
    if (isExistingCatalog.rowCount === 0) {
      throw new InvariantError(`Catalog dengan ID ${idCatalog} tidak ditemukan`);
    }

    const idVariant = `var-${Date.now()}`;
    const createdAt = new Date().toISOString();

    await this._pool.query(
      'INSERT INTO variants (id, catalog_id, sku, color, size, stock, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [idVariant, idCatalog, sku, color, size, stock, createdAt]
    );

    return {
      id: idVariant,
      catalogId: idCatalog,
      sku,
      color,
      size,
      stock,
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

  async editVariantByIdCatalog(idCatalog, idVariant, updatedVariant, { userId }) {
    const { sku, color, size, stock } = updatedVariant;

    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE id = $1', [idCatalog]);
    if (isExistingCatalog.rowCount === 0) {
      throw new InvariantError(`Catalog dengan ID ${idCatalog} tidak ditemukan`);
    }

    const isExistingVariant = await this._pool.query('SELECT * FROM variants WHERE id = $1 AND catalog_id = $2', [idVariant, idCatalog]);
    if (isExistingVariant.rowCount === 0) {
      throw new InvariantError(`Varian dengan ID ${idVariant} tidak ditemukan untuk Catalog dengan ID ${idCatalog}`);
    }

    const updatedAt = new Date().toISOString();

    await this._pool.query(
      'UPDATE variants SET sku = $1, color = $2, size = $3, stock = $4, updated_at = $5 WHERE id = $6 AND catalog_id = $7',
      [sku, color, size, stock, updatedAt, idVariant, idCatalog]
    );

    return {
      id: idVariant,
      catalogId: idCatalog,
      sku,
      color,
      size,
      stock,
      updatedAt
    };
  }

  async deleteVariantById(idVariant) {
    const isExistingVariant = await this._pool.query('SELECT * FROM variants WHERE id = $1', [idVariant]);
    if (isExistingVariant.rowCount === 0) {
      throw new InvariantError(`Varian dengan ID ${idVariant} tidak ditemukan`);
    }

    await this._pool.query('DELETE FROM variants WHERE id = $1', [idVariant]);
  }

  async deleteCatalogById(idCatalog) {
    const isExistingCatalog = await this._pool.query('SELECT * FROM catalogs WHERE id = $1', [idCatalog]);
    if (isExistingCatalog.rowCount === 0) {
      throw new InvariantError(`Catalog dengan ID ${idCatalog} tidak ditemukan`);
    }

    await this._pool.query('DELETE FROM Catalogs WHERE id = $1', [idCatalog]);
  }

  async updateInventoryRecord(
    { variantId, recordType, sourceOrDestination, updatedStock },
    { userId }
  ) {
    const isExistingVariant = await this._pool.query('SELECT * FROM variants WHERE id = $1', [variantId]);
    if (isExistingVariant.rowCount === 0) {
      throw new InvariantError(`Varian dengan ID ${variantId} tidak ditemukan`);
    }

    const updatedAt = new Date().toISOString();

    await this._pool.query(
      'UPDATE variants SET update_by_user_id = $1, reason = $2, type = $3, stock = $4, updated_at = $5 WHERE id = $6',
      [userId, sourceOrDestination, recordType, updatedStock, updatedAt, variantId]
    );

    return {
      variantId,
      recordType,
      sourceOrDestination,
      updatedStock,
      updatedAt
    };
  }
}