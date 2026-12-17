import Joi from 'joi';
import {
  RECORD_TYPES,
  RECORD_TYPE_VALUES,
  DISTRIBUTION_CHANNELS,
  RETURN_SOURCES,
  REASON_REQUIRED_TYPES,
} from '../../constants/stockMovement.js';

export const StockMovementPayloadSchema = Joi.object({
  variantId: Joi.string().trim().required().messages({
    'any.required': 'Varian wajib dipilih',
    'string.empty': 'Varian wajib dipilih',
  }),

  recordType: Joi.string()
    .valid(...RECORD_TYPE_VALUES)
    .required()
    .messages({
      'any.only': `Jenis pergerakan harus salah satu dari: ${RECORD_TYPE_VALUES.join(', ')}`,
      'any.required': 'Jenis pergerakan wajib diisi',
    }),

  quantity: Joi.when('recordType', {
    is: RECORD_TYPES.ADJUSTMENT,
    then: Joi.number().integer().invalid(0).required().messages({
      'any.invalid': 'Jumlah penyesuaian tidak boleh 0',
    }),
    otherwise: Joi.number().integer().min(1).required().messages({
      'number.min': 'Jumlah harus lebih dari 0',
    }),
  }).messages({
    'number.base': 'Jumlah harus berupa angka',
    'number.integer': 'Jumlah harus berupa bilangan bulat',
    'any.required': 'Jumlah wajib diisi',
  }),

  sourceOrDestination: Joi.when('recordType', {
    switch: [
      {
        is: RECORD_TYPES.DISTRIBUTION,
        then: Joi.string().valid(...DISTRIBUTION_CHANNELS).required().messages({
          'any.only': `Tujuan distribusi harus ${DISTRIBUTION_CHANNELS.join(', ')}`,
          'any.required': 'Tujuan distribusi wajib dipilih',
        }),
      },
      {
        is: RECORD_TYPES.RETURN,
        then: Joi.string().valid(...RETURN_SOURCES).required().messages({
          'any.only': `Sumber retur harus ${RETURN_SOURCES.join(' atau ')}`,
          'any.required': 'Sumber retur wajib dipilih',
        }),
      },
    ],
    otherwise: Joi.string().trim().max(255).allow('', null),
  }),

  reason: Joi.when('recordType', {
    is: Joi.valid(...REASON_REQUIRED_TYPES),
    then: Joi.string().trim().min(3).max(500).required().messages({
      'any.required': 'Alasan wajib diisi untuk barang rusak dan penyesuaian stok',
      'string.empty': 'Alasan wajib diisi untuk barang rusak dan penyesuaian stok',
      'string.min': 'Alasan minimal 3 karakter',
    }),
    otherwise: Joi.string().trim().max(500).allow('', null),
  }),
});
