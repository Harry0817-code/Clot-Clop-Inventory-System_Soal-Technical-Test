import { Pool } from "pg";
import { nanoid } from "nanoid";
import InvariantError from '../exceptions/InvariantError.js'

export default class InventoryRecordService {
  constructor() {
    this._pool = new Pool();
  }

  async addInventoryRecord(record, { userId }) {
    const {
      variantId,
      recordType,
      sourceOrDestination,
      updatedStock,
    } = record;

    const id = `inventory-record-${nanoid()}`;
    const createdAt = new Date().toISOString();

    const query = {
      text: 'INSERT INTO inventory_records (id, variant_id, recorded_by, record_type, source_or_destination, quantity, updated_at) VALUES($1, $2, $3, $4, $5, $6, $7) RETURNING id',
      values: [id, variantId, userId, recordType, sourceOrDestination, updatedStock, createdAt],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError('Gagal menambahkan Catalog dan Varian');
    }

    return result.rows[0];
  }

  async getAllActivityInventoryRecord({ userId }) {
    const query = {
      text: `
            select 
              ctg.name, 
              vr.color, vr.size,vr.sku,
              ir.record_type, ir.source_or_destination, ir.updated_at, ir.quantity  
              from inventory_records as ir
            inner join variants as vr on vr.id = ir.variant_id
            inner join catalogs as ctg on ctg.id = vr.catalog_id
            where ir.recorded_by = $1
            order by ir.updated_at DESC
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

    const query = 
    `
      select 
        ctg.name, 
        vr.color, vr.size,vr.sku,
        ir.record_type, ir.source_or_destination, 
        usr.fullname,
        ir.updated_at, ir.quantity  
        from inventory_records as ir
      inner join variants as vr on vr.id = ir.variant_id
      inner join catalogs as ctg on ctg.id = vr.catalog_id
      inner join users as usr on usr.id = ir.recorded_by
      order by ir.updated_at DESC
    `;

    const result = await this._pool.query(query);
    return result.rows;
  }
}