/**
 * Seeder data demo Clot-Clop Inventory.
 *
 *   npm run seed         -> aman dijalankan berulang: data yang sudah ada dilewati
 *   npm run seed:reset   -> MENGHAPUS semua data aplikasi (users, katalog, varian, riwayat, token), lalu isi ulang
 *
 * Aturan yang dijaga (sama dengan API):
 * - produk/varian/pergerakan dilewatkan ke validator Joi yang dipakai endpoint;
 * - stok dihitung dengan menjalankan ulang pergerakan (calculateStockDelta), tidak boleh minus;
 * - stock_before / stock_after diisi tiap langkah, stok varian = stock_after terakhir;
 * - semua ditulis dalam SATU transaksi: gagal di satu titik = tidak ada data yang tersimpan.
 */

import 'dotenv/config';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';

import CatalogAndVariantValidator from '../src/validator/catalog_and_variant/index.js';
import InventoryRecordValidator from '../src/validator/inventory_record/index.js';
import { calculateStockDelta, insertStockRecord } from '../src/services/InventoryRecordService.js';
import { RECORD_TYPES, DEFAULT_LOCATION, MOVEMENT_ALLOWED_ROLES } from '../src/constants/stockMovement.js';
import { NORMALIZE_SQL } from '../src/constants/catalog.js';
import { SEED_USERS, SEED_PRODUCTS, CATALOG_OWNER_KEY } from './data.js';

const RESET = process.argv.includes('--reset');

// [hariLalu, 'JJ:MM'] -> Date (waktu lokal)
function toTimestamp([daysAgo, time], now) {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// Error validasi diberi label posisi data supaya mudah dicari di data.js
function withLabel(label, fn) {
  try {
    return fn();
  } catch (error) {
    throw new Error(`${label}: ${error.message}`);
  }
}

/**
 * Tahap 1 (tanpa database): validasi seluruh data dan hitung stok tiap langkah.
 * Kalau ada satu saja yang melanggar aturan, seeder berhenti sebelum menyentuh database.
 */
function buildPlan(now) {
  const userByKey = new Map(SEED_USERS.map((user) => [user.key, user]));

  return SEED_PRODUCTS.map((product) => {
    const variants = product.variants.map((variant) => {
      const variantLabel = `${product.name} ${variant.color}/${variant.size}`;

      const clean = withLabel(variantLabel, () => CatalogAndVariantValidator.validateAddCatalogAndVariantPayload({
        product: { name: product.name, category: product.category },
        variant: { sku: variant.sku, color: variant.color, size: variant.size, stock: 0 },
      }));

      let stock = 0;
      let previousAt = null;

      const records = variant.movements.map((movement, index) => {
        const label = `${variantLabel} gerakan #${index + 1}`;

        if (index === 0 && !(movement.recordType === RECORD_TYPES.PRODUCTION && movement.reason === 'Stok awal')) {
          throw new Error(`${label}: gerakan pertama harus Produksi "Stok awal"`);
        }

        const recorder = userByKey.get(movement.by);
        if (!recorder || !MOVEMENT_ALLOWED_ROLES.includes(recorder.role)) {
          throw new Error(`${label}: pencatat "${movement.by}" tidak ada atau bukan ${MOVEMENT_ALLOWED_ROLES.join('/')}`);
        }

        const payload = withLabel(label, () => InventoryRecordValidator.validateStockMovementPayload({
          variantId: variant.sku,
          recordType: movement.recordType,
          quantity: movement.quantity,
          sourceOrDestination: movement.sourceOrDestination,
          reason: movement.reason,
        }));

        const createdAt = toTimestamp(movement.at, now);
        if (previousAt && createdAt <= previousAt) {
          throw new Error(`${label}: waktu harus setelah gerakan sebelumnya`);
        }
        if (createdAt >= now) {
          throw new Error(`${label}: waktu tidak boleh di masa depan`);
        }
        previousAt = createdAt;

        const delta = withLabel(label, () => calculateStockDelta(payload.recordType, payload.quantity));
        const stockBefore = stock;
        const stockAfter = stockBefore + delta;

        if (stockAfter < 0) {
          throw new Error(`${label}: stok tidak mencukupi. Stok tersedia: ${stockBefore}, diminta: ${Math.abs(delta)}`);
        }
        stock = stockAfter;

        return {
          userKey: movement.by,
          recordType: payload.recordType,
          sourceOrDestination: payload.sourceOrDestination || DEFAULT_LOCATION[payload.recordType] || '-',
          reason: payload.reason || null,
          quantity: delta,
          stockBefore,
          stockAfter,
          createdAt,
        };
      });

      return {
        ...clean.variant,
        product: clean.product,
        finalStock: stock,
        createdAt: records[0].createdAt,
        records,
      };
    });

    return {
      ...variants[0].product,
      createdAt: new Date(Math.min(...variants.map((variant) => variant.createdAt))),
      variants,
    };
  });
}

async function seedUsers(client, summary) {
  const users = new Map();

  for (const user of SEED_USERS) {
    const existing = await client.query('SELECT id, role FROM users WHERE email = $1', [user.email]);

    if (existing.rowCount) {
      const { id, role } = existing.rows[0];
      if (role !== user.role) {
        throw new Error(
          `Email ${user.email} sudah dipakai dengan role "${role}" (seeder mengharapkan "${user.role}"). `
          + 'Perbaiki datanya atau jalankan npm run seed:reset.'
        );
      }
      users.set(user.key, { id, role });
      summary.users.existing += 1;
      continue;
    }

    const id = `${user.role}-${nanoid(10)}`;
    const hashedPassword = await bcrypt.hash(user.password, 10);
    await client.query(
      'INSERT INTO users (id, fullname, email, password, role) VALUES ($1, $2, $3, $4, $5)',
      [id, user.fullname, user.email, hashedPassword, user.role]
    );
    users.set(user.key, { id, role: user.role });
    summary.users.created += 1;
  }

  return users;
}

async function seedCatalog(client, product, ownerId, summary) {
  const existing = await client.query(
    `SELECT id FROM catalogs WHERE name_normalized = ${NORMALIZE_SQL('$1')}`,
    [product.name]
  );

  if (existing.rowCount) {
    summary.products.existing += 1;
    return existing.rows[0].id;
  }

  const id = `cat-${nanoid(16)}`;
  await client.query(
    'INSERT INTO catalogs (id, name, category, created_at, user_id) VALUES ($1, $2, $3, $4, $5)',
    [id, product.name, product.category, product.createdAt, ownerId]
  );
  summary.products.created += 1;
  return id;
}

// Mengembalikan id varian baru, atau null jika varian (warna + ukuran) sudah ada di produk ini
async function seedVariant(client, catalogId, variant, users, summary) {
  const existing = await client.query(
    `SELECT id FROM variants
     WHERE catalog_id = $1 AND color_normalized = ${NORMALIZE_SQL('$2')} AND size = $3`,
    [catalogId, variant.color, variant.size]
  );

  if (existing.rowCount) {
    summary.variants.existing += 1;
    return null;
  }

  const skuOwner = await client.query('SELECT id FROM variants WHERE sku = $1', [variant.sku]);
  if (skuOwner.rowCount) {
    throw new Error(`SKU ${variant.sku} sudah dipakai varian lain (${skuOwner.rows[0].id})`);
  }

  const id = `var-${nanoid(16)}`;
  await client.query(
    `INSERT INTO variants (id, catalog_id, sku, color, size, stock, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, catalogId, variant.sku, variant.color, variant.size, variant.finalStock, variant.createdAt]
  );

  for (const record of variant.records) {
    await insertStockRecord(client, {
      variantId: id,
      userId: users.get(record.userKey).id,
      recordType: record.recordType,
      sourceOrDestination: record.sourceOrDestination,
      quantity: record.quantity,
      stockBefore: record.stockBefore,
      stockAfter: record.stockAfter,
      reason: record.reason,
      createdAt: record.createdAt,
    });
  }

  summary.variants.created += 1;
  summary.records += variant.records.length;
  return id;
}

/**
 * Rekonsiliasi varian hasil seed, dibaca ulang dari database sebelum COMMIT:
 * - stok varian = jumlah semua quantity riwayatnya (dimulai dari 0)
 * - stock_before tiap record = stock_after record sebelumnya (rantai tidak putus)
 * - stock_after record terakhir = stok varian
 */
async function verifyStockLedger(client, variantIds) {
  if (!variantIds.length) return;

  const result = await client.query(
    `WITH ledger AS (
       SELECT
         variant_id, quantity, stock_before, stock_after,
         LAG(stock_after, 1, 0) OVER w AS previous_after,
         ROW_NUMBER() OVER (PARTITION BY variant_id ORDER BY created_at DESC, id DESC) AS rank_desc
       FROM inventory_records
       WHERE variant_id = ANY($1)
       WINDOW w AS (PARTITION BY variant_id ORDER BY created_at, id)
     )
     SELECT
       v.sku, v.stock,
       COALESCE(SUM(l.quantity), 0)::int AS total_quantity,
       COALESCE(BOOL_AND(l.stock_before = l.previous_after), true) AS chain_ok,
       MAX(l.stock_after) FILTER (WHERE l.rank_desc = 1) AS last_stock_after
     FROM variants v
     LEFT JOIN ledger l ON l.variant_id = v.id
     WHERE v.id = ANY($1)
     GROUP BY v.id, v.sku, v.stock`,
    [variantIds]
  );

  const broken = result.rows.filter((row) => row.total_quantity !== row.stock
    || !row.chain_ok
    || row.last_stock_after !== row.stock);

  if (broken.length) {
    throw new Error(`Rekonsiliasi stok gagal untuk SKU: ${broken.map((row) => row.sku).join(', ')}`);
  }
}

async function main() {
  const now = new Date();
  const plan = buildPlan(now);

  const pool = new Pool();
  const client = await pool.connect();

  const summary = {
    users: { created: 0, existing: 0 },
    products: { created: 0, existing: 0 },
    variants: { created: 0, existing: 0 },
    records: 0,
  };
  const variantRows = [];

  try {
    await client.query('BEGIN');

    if (RESET) {
      // Satu perintah untuk semua tabel yang saling ber-FK (RESTRICT), jadi tidak perlu CASCADE
      await client.query('TRUNCATE inventory_records, authentications, variants, catalogs, users');
      console.log('⚠️  Mode reset: semua data aplikasi dihapus.');
    }

    const users = await seedUsers(client, summary);
    const ownerId = users.get(CATALOG_OWNER_KEY).id;
    const createdVariantIds = [];

    for (const product of plan) {
      const catalogId = await seedCatalog(client, product, ownerId, summary);

      for (const variant of product.variants) {
        const variantId = await seedVariant(client, catalogId, variant, users, summary);
        if (variantId) createdVariantIds.push(variantId);

        variantRows.push({
          produk: product.name,
          varian: `${variant.color} / ${variant.size}`,
          sku: variant.sku,
          stok: variantId ? variant.finalStock : '-',
          gerakan: variantId ? variant.records.length : '-',
          status: variantId ? 'dibuat' : 'sudah ada (dilewati)',
        });
      }
    }

    await verifyStockLedger(client, createdVariantIds);

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }

  console.log('\n✅ Seeder selesai.');
  console.log(`   Akun   : ${summary.users.created} dibuat, ${summary.users.existing} sudah ada`);
  console.log(`   Produk : ${summary.products.created} dibuat, ${summary.products.existing} sudah ada`);
  console.log(`   Varian : ${summary.variants.created} dibuat, ${summary.variants.existing} sudah ada`);
  console.log(`   Riwayat: ${summary.records} pergerakan stok dicatat\n`);
  console.table(variantRows);

  console.log('\nAkun demo:');
  console.table(SEED_USERS.map(({ email, password, role }) => ({ email, password, role })));
}

main().catch((error) => {
  console.error('\n❌ Seeder gagal, tidak ada data yang disimpan.');
  console.error(`   ${error.message}`);
  if (error.detail) console.error(`   ${error.detail}`);
  process.exitCode = 1;
});
