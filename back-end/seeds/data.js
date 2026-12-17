/**
 * Data demo untuk `npm run seed`.
 *
 * - Akun: kredensial sama dengan front-end/src/utils/demoAccounts.js (tombol "Akun Demo" di halaman login).
 * - Produk: 6 produk, 17 varian, ukuran hanya S/M/L/XL.
 * - Pergerakan stok: urut waktu per varian. Gerakan pertama selalu "Produksi" dengan alasan "Stok awal",
 *   sama seperti saat admin membuat varian lewat API. Stok akhir varian TIDAK ditulis di sini:
 *   seeder menghitungnya dengan menjalankan ulang pergerakan, dan menolak jika stok sempat minus.
 *
 * `at: [hariLalu, 'JJ:MM']` = jam tertentu pada N hari sebelum seeder dijalankan.
 */

import { RECORD_TYPES } from '../src/constants/stockMovement.js';

export const SEED_USERS = [
  { key: 'rina', fullname: 'Rina Kusuma', role: 'staff', email: 'rina@clotclop.com', password: 'staffrina' },
  { key: 'budi', fullname: 'Budi Rahmat', role: 'staff', email: 'budi@clotclop.com', password: 'staffbudi' },
  { key: 'admin', fullname: 'Andi Wijaya', role: 'admin', email: 'admin@clotclop.com', password: 'admin' },
  { key: 'owner', fullname: 'Hendra Pratama', role: 'owner', email: 'owner@clotclop.com', password: 'owner' },
];

// Pembuat produk (kolom catalogs.user_id)
export const CATALOG_OWNER_KEY = 'admin';

// ---- Helper pergerakan stok ----
const stokAwal = (quantity, at) => ({
  recordType: RECORD_TYPES.PRODUCTION, quantity, by: 'admin', reason: 'Stok awal', at,
});
const produksi = (quantity, by, at) => ({
  recordType: RECORD_TYPES.PRODUCTION, quantity, by, sourceOrDestination: 'Workshop', at,
});
const distribusi = (quantity, sourceOrDestination, by, at) => ({
  recordType: RECORD_TYPES.DISTRIBUTION, quantity, sourceOrDestination, by, at,
});
const retur = (quantity, sourceOrDestination, by, at) => ({
  recordType: RECORD_TYPES.RETURN, quantity, sourceOrDestination, by, at,
});
const rusak = (quantity, reason, by, at) => ({
  recordType: RECORD_TYPES.DAMAGED, quantity, reason, by, at,
});
// quantity bertanda: + menambah, - mengurangi
const penyesuaian = (quantity, reason, by, at) => ({
  recordType: RECORD_TYPES.ADJUSTMENT, quantity, reason, by, at,
});

export const SEED_PRODUCTS = [
  {
    name: 'Kaos Polos Basic',
    category: 'Kaos',
    variants: [
      {
        sku: 'CC-KAO-HIT-S-101', color: 'Hitam', size: 'S',
        movements: [
          stokAwal(40, [14, '08:00']),
          distribusi(12, 'Marketplace', 'rina', [12, '10:00']),
          distribusi(8, 'Toko Offline', 'budi', [9, '14:00']),
          retur(2, 'Toko Offline', 'rina', [7, '11:00']),
          distribusi(10, 'Reseller', 'budi', [4, '13:30']),
        ],
      },
      {
        sku: 'CC-KAO-HIT-M-102', color: 'Hitam', size: 'M',
        movements: [
          stokAwal(50, [14, '08:05']),
          distribusi(20, 'Marketplace', 'rina', [11, '09:30']),
          rusak(3, 'Jahitan lepas di bagian bahu', 'budi', [8, '15:00']),
          produksi(25, 'rina', [6, '08:30']),
          distribusi(15, 'Reseller', 'budi', [2, '16:00']),
        ],
      },
      {
        sku: 'CC-KAO-HIT-L-103', color: 'Hitam', size: 'L',
        movements: [
          stokAwal(45, [14, '08:10']),
          distribusi(18, 'Toko Offline', 'budi', [10, '10:15']),
          distribusi(15, 'Marketplace', 'rina', [5, '11:45']),
          penyesuaian(-2, 'Selisih stock opname: fisik kurang 2 pcs', 'rina', [1, '17:00']),
        ],
      },
      {
        // Contoh stok habis
        sku: 'CC-KAO-PUT-M-104', color: 'Putih', size: 'M',
        movements: [
          stokAwal(30, [13, '09:00']),
          distribusi(12, 'Marketplace', 'rina', [9, '10:30']),
          distribusi(10, 'Reseller', 'budi', [6, '14:15']),
          distribusi(8, 'Toko Offline', 'rina', [3, '09:45']),
        ],
      },
    ],
  },
  {
    name: 'Kemeja Flanel Kotak',
    category: 'Kemeja',
    variants: [
      {
        // Contoh stok menipis
        sku: 'CC-KEM-MER-L-201', color: 'Merah', size: 'L',
        movements: [
          stokAwal(25, [13, '09:30']),
          distribusi(10, 'Toko Offline', 'rina', [10, '13:00']),
          retur(1, 'Reseller', 'budi', [8, '10:00']),
          rusak(1, 'Kancing hilang saat pengecekan QC', 'budi', [8, '10:10']),
          distribusi(12, 'Marketplace', 'budi', [3, '15:30']),
        ],
      },
      {
        sku: 'CC-KEM-BIR-M-202', color: 'Biru', size: 'M',
        movements: [
          stokAwal(20, [13, '09:35']),
          distribusi(6, 'Reseller', 'rina', [7, '11:00']),
          penyesuaian(1, 'Stock opname: ditemukan 1 pcs di rak retur', 'rina', [1, '17:10']),
        ],
      },
      {
        sku: 'CC-KEM-BIR-XL-203', color: 'Biru', size: 'XL',
        movements: [
          stokAwal(15, [13, '09:40']),
          distribusi(5, 'Marketplace', 'budi', [5, '10:00']),
        ],
      },
    ],
  },
  {
    name: 'Hoodie Zipper Oversize',
    category: 'Hoodie',
    variants: [
      {
        sku: 'CC-HOO-ABU-M-301', color: 'Abu Muda', size: 'M',
        movements: [
          stokAwal(30, [12, '08:30']),
          distribusi(10, 'Marketplace', 'rina', [9, '09:00']),
          distribusi(5, 'Toko Offline', 'budi', [6, '13:00']),
          retur(2, 'Toko Offline', 'budi', [4, '10:30']),
        ],
      },
      {
        sku: 'CC-HOO-ABU-L-302', color: 'Abu Muda', size: 'L',
        movements: [
          stokAwal(30, [12, '08:35']),
          distribusi(14, 'Reseller', 'budi', [8, '14:00']),
          rusak(2, 'Resleting macet', 'rina', [5, '16:00']),
          produksi(20, 'rina', [2, '08:00']),
        ],
      },
      {
        sku: 'CC-HOO-NAV-XL-303', color: 'Navy', size: 'XL',
        movements: [
          stokAwal(20, [12, '08:40']),
          distribusi(8, 'Marketplace', 'rina', [7, '15:00']),
          distribusi(6, 'Toko Offline', 'budi', [3, '11:00']),
        ],
      },
    ],
  },
  {
    name: 'Celana Chino Slim',
    category: 'Celana',
    variants: [
      {
        sku: 'CC-CEL-KRE-M-401', color: 'Krem', size: 'M',
        movements: [
          stokAwal(35, [11, '09:00']),
          distribusi(15, 'Toko Offline', 'rina', [8, '11:30']),
          retur(3, 'Reseller', 'budi', [5, '09:15']),
          distribusi(10, 'Marketplace', 'rina', [2, '14:45']),
        ],
      },
      {
        sku: 'CC-CEL-KRE-L-402', color: 'Krem', size: 'L',
        movements: [
          stokAwal(35, [11, '09:05']),
          distribusi(12, 'Reseller', 'budi', [6, '10:45']),
          rusak(1, 'Noda luntur pada kain', 'rina', [4, '16:30']),
        ],
      },
      {
        sku: 'CC-CEL-HIT-L-403', color: 'Hitam', size: 'L',
        movements: [
          stokAwal(25, [11, '09:10']),
          distribusi(9, 'Marketplace', 'budi', [7, '13:15']),
          penyesuaian(-1, 'Selisih stock opname: fisik kurang 1 pcs', 'rina', [1, '17:20']),
        ],
      },
    ],
  },
  {
    name: 'Jaket Denim Classic',
    category: 'Jaket',
    variants: [
      {
        sku: 'CC-JAK-BIR-M-501', color: 'Biru Denim', size: 'M',
        movements: [
          stokAwal(18, [10, '10:00']),
          distribusi(6, 'Toko Offline', 'rina', [6, '15:45']),
          distribusi(4, 'Marketplace', 'budi', [2, '10:20']),
        ],
      },
      {
        sku: 'CC-JAK-BIR-L-502', color: 'Biru Denim', size: 'L',
        movements: [
          stokAwal(18, [10, '10:05']),
          distribusi(7, 'Reseller', 'rina', [5, '13:40']),
          retur(1, 'Reseller', 'budi', [3, '11:10']),
        ],
      },
    ],
  },
  {
    name: 'Polo Shirt Pique',
    category: 'Kaos',
    variants: [
      {
        sku: 'CC-KAO-HIJ-M-601', color: 'Hijau Army', size: 'M',
        movements: [
          stokAwal(24, [9, '09:00']),
          distribusi(10, 'Marketplace', 'budi', [6, '09:50']),
          distribusi(8, 'Toko Offline', 'rina', [3, '14:20']),
          rusak(1, 'Sablon logo cacat', 'budi', [1, '15:00']),
        ],
      },
      {
        sku: 'CC-KAO-PUT-L-602', color: 'Putih', size: 'L',
        movements: [
          stokAwal(24, [9, '09:05']),
          distribusi(9, 'Reseller', 'budi', [4, '12:30']),
        ],
      },
    ],
  },
];
