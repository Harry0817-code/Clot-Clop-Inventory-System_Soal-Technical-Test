import { Pool } from "pg";
import { nanoid } from "nanoid";
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';
import AuthorizationError from '../exceptions/AuthorizationError.js';
import {
  RECORD_TYPES,
  STOCK_DIRECTION,
  DEFAULT_LOCATION,
  MOVEMENT_ALLOWED_ROLES,
} from '../constants/stockMovement.js';

/**
 * Perubahan stok (delta bertanda) untuk satu pergerakan.
 * Masuk = +qty, keluar = -qty, penyesuaian = mengikuti tanda quantity dari client.
 * Dipakai service (API) dan seeder, supaya aturannya hanya ada di satu tempat.
 */
export function calculateStockDelta(recordType, quantity) {
  const direction = STOCK_DIRECTION[recordType];

  if (direction === undefined) {
    throw new InvariantError(`Jenis pergerakan ${recordType} tidak dikenal`);
  }

  if (recordType === RECORD_TYPES.ADJUSTMENT) {
    return quantity;
  }

  return direction * Math.abs(quantity);
}

/**
 * Menyimpan satu baris riwayat pergerakan stok.
 * Dipanggil di dalam transaksi yang sedang berjalan (client yang sama),
 * sehingga perubahan stok dan riwayatnya selalu tersimpan bersamaan.
 * `createdAt` opsional (dipakai seeder untuk riwayat contoh); default waktu sekarang.
 */
export async function insertStockRecord(client, {
  variantId,
  userId,
  recordType,
  sourceOrDestination,
  quantity,
  stockBefore,
  stockAfter,
  reason = null,
  createdAt = null,
}) {
  const id = `inventory-record-${nanoid()}`;

  const result = await client.query({
    text: `
      INSERT INTO inventory_records
        (id, variant_id, recorded_by, record_type, source_or_destination,
         quantity, stock_before, stock_after, reason, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::timestamp, CURRENT_TIMESTAMP))
      RETURNING id, created_at`,
    values: [id, variantId, userId, recordType, sourceOrDestination,
      quantity, stockBefore, stockAfter, reason, createdAt],
  });

  return result.rows[0];
}

export default class InventoryRecordService {
  constructor() {
    this._pool = new Pool();
  }

  /**
   * Mencatat pergerakan stok secara atomik:
   * kunci baris varian -> hitung stok baru -> tolak jika minus -> update stok + simpan riwayat.
   * `movement` diasumsikan sudah lolos InventoryRecordValidator.
   */
  async addStockMovement(movement, { userId }) {
    const {
      variantId,
      recordType,
      quantity,
      sourceOrDestination,
      reason,
    } = movement;

    const client = await this._pool.connect();

    try {
      await client.query('BEGIN');

      await this._verifyCanRecordMovement(client, userId);

      // FOR UPDATE: transaksi lain pada varian yang sama menunggu sampai transaksi ini selesai
      const variantResult = await client.query({
        text: 'SELECT id, stock FROM variants WHERE id = $1 FOR UPDATE',
        values: [variantId],
      });

      if (!variantResult.rowCount) {
        throw new NotFoundError(`Varian dengan ID ${variantId} tidak ditemukan`);
      }

      const stockBefore = variantResult.rows[0].stock;
      const delta = calculateStockDelta(recordType, quantity);
      const stockAfter = stockBefore + delta;

      if (stockAfter < 0) {
        throw new InvariantError(
          `Stok tidak mencukupi. Stok tersedia: ${stockBefore}, diminta: ${Math.abs(delta)}`
        );
      }

      await client.query({
        text: 'UPDATE variants SET stock = $1 WHERE id = $2',
        values: [stockAfter, variantId],
      });

      const record = await insertStockRecord(client, {
        variantId,
        userId,
        recordType,
        sourceOrDestination: sourceOrDestination || DEFAULT_LOCATION[recordType] || '-',
        quantity: delta,
        stockBefore,
        stockAfter,
        reason: reason || null,
      });

      await client.query('COMMIT');

      return {
        id: record.id,
        variantId,
        recordType,
        quantity: delta,
        stockBefore,
        stockAfter,
        createdAt: record.created_at,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getAllActivityInventoryRecord({ userId }) {
    const query = {
      text: `
        SELECT
          ir.id,
          ctg.name,
          vr.color, vr.size, vr.sku,
          ir.record_type, ir.source_or_destination, ir.reason,
          ir.quantity, ir.stock_before, ir.stock_after,
          ir.created_at
        FROM inventory_records AS ir
        INNER JOIN variants AS vr ON vr.id = ir.variant_id
        INNER JOIN catalogs AS ctg ON ctg.id = vr.catalog_id
        WHERE ir.recorded_by = $1
        ORDER BY ir.created_at DESC
      `,
      values: [userId]
    };

    const result = await this._pool.query(query);
    return result.rows;
  }

  async getAllActivityInventoryRecordForOwner({ userId }) {
    const isOwnerLogin = await this._pool.query({
      text: 'SELECT * FROM users WHERE id = $1 AND role = $2',
      values: [userId, 'owner'],
    });

    if (!isOwnerLogin.rows.length) {
      throw new InvariantError('Anda bukan pemilik toko');
    }

    const query = `
      SELECT
        ir.id,
        ctg.name,
        vr.color, vr.size, vr.sku,
        ir.record_type, ir.source_or_destination, ir.reason,
        usr.fullname,
        ir.quantity, ir.stock_before, ir.stock_after,
        ir.created_at
      FROM inventory_records AS ir
      INNER JOIN variants AS vr ON vr.id = ir.variant_id
      INNER JOIN catalogs AS ctg ON ctg.id = vr.catalog_id
      INNER JOIN users AS usr ON usr.id = ir.recorded_by
      ORDER BY ir.created_at DESC
    `;

    const result = await this._pool.query(query);
    return result.rows;
  }

  async _verifyCanRecordMovement(client, userId) {
    const result = await client.query({
      text: 'SELECT role FROM users WHERE id = $1',
      values: [userId],
    });

    if (!result.rowCount || !MOVEMENT_ALLOWED_ROLES.includes(result.rows[0].role)) {
      throw new AuthorizationError('Anda tidak memiliki akses untuk mencatat pergerakan stok');
    }
  }
}
