import Joi from 'joi';
import { VARIANT_SIZES } from '../../constants/catalog.js';

// Rapikan spasi di tengah teks: "Kaos   Basic" -> "Kaos Basic" (nama yang disimpan tetap rapi)
const cleanText = (max, label) => Joi.string()
  .trim()
  .max(max)
  .pattern(/[\p{L}\p{N}]/u) // minimal satu huruf/angka, sejalan dengan CHECK *_not_blank di DB
  .custom((value) => value.replace(/\s+/g, ' '))
  .required()
  .messages({
    'any.required': `${label} wajib diisi`,
    'string.empty': `${label} wajib diisi`,
    'string.max': `${label} maksimal ${max} karakter`,
    'string.pattern.base': `${label} harus mengandung huruf atau angka`,
  });

const variantFields = {
  sku: Joi.string().trim().uppercase().max(100).required().messages({
    'any.required': 'SKU wajib diisi',
    'string.empty': 'SKU wajib diisi',
    'string.max': 'SKU maksimal 100 karakter',
  }),
  color: cleanText(50, 'Warna'),
  size: Joi.string().trim().uppercase().valid(...VARIANT_SIZES).required().messages({
    'any.only': `Ukuran harus salah satu dari: ${VARIANT_SIZES.join(', ')}`,
    'any.required': 'Ukuran wajib dipilih',
  }),
};

const initialStock = Joi.number().integer().min(0).default(0).messages({
  'number.base': 'Stok awal harus berupa angka',
  'number.integer': 'Stok awal harus berupa bilangan bulat',
  'number.min': 'Stok awal tidak boleh minus',
});

export const AddCatalogAndVariantPayloadSchema = Joi.object({
  product: Joi.object({
    name: cleanText(100, 'Nama produk'),
    category: cleanText(100, 'Kategori'),
  }).required(),
  variant: Joi.object({ ...variantFields, stock: initialStock }).required(),
});

export const AddVariantPayloadSchema = Joi.object({
  product: Joi.object({
    id: Joi.string().trim().required().messages({ 'any.required': 'ID produk wajib diisi' }),
  }).required(),
  variant: Joi.object({ ...variantFields, stock: initialStock }).required(),
});

// Stok tidak ikut di edit: stok hanya berubah lewat pergerakan stok
export const EditVariantPayloadSchema = Joi.object({
  idCatalog: Joi.string().trim().required().messages({ 'any.required': 'ID produk wajib diisi' }),
  idVariant: Joi.string().trim().required().messages({ 'any.required': 'ID varian wajib diisi' }),
  updatedVariant: Joi.object(variantFields).required(),
});
