import {
  AddCatalogAndVariantPayloadSchema,
  AddVariantPayloadSchema,
  EditVariantPayloadSchema,
} from './schema.js';
import InvariantError from '../../exceptions/InvariantError.js';

// Mengembalikan payload yang sudah dibersihkan (trim, spasi dirapikan, SKU & ukuran huruf besar)
const validate = (schema, payload) => {
  const { error, value } = schema.validate(payload ?? {}, {
    convert: true,
    stripUnknown: true,
  });

  if (error) {
    throw new InvariantError(error.message);
  }

  return value;
};

const CatalogAndVariantValidator = {
  validateAddCatalogAndVariantPayload: (payload) => validate(AddCatalogAndVariantPayloadSchema, payload),
  validateAddVariantPayload: (payload) => validate(AddVariantPayloadSchema, payload),
  validateEditVariantPayload: (payload) => validate(EditVariantPayloadSchema, payload),
};

export default CatalogAndVariantValidator;
