import { StockMovementPayloadSchema } from './schema.js';
import InvariantError from '../../exceptions/InvariantError.js';

const InventoryRecordValidator = {
  // Mengembalikan payload yang sudah dibersihkan (trim, konversi angka)
  validateStockMovementPayload: (payload) => {
    const { error, value } = StockMovementPayloadSchema.validate(payload ?? {}, {
      convert: true,
      stripUnknown: true,
    });

    if (error) {
      throw new InvariantError(error.message);
    }

    return value;
  },
};

export default InventoryRecordValidator;
