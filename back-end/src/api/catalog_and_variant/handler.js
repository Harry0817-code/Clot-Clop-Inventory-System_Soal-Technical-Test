import ClientError from '../../exceptions/ClientError.js'

export default class CatalogAndVariantHandler {
  constructor(service) {
    this._service = service;

    this.getAllCatalogAndVariantHandler = this.getAllCatalogAndVariantHandler.bind(this);
    this.postCatalogAndVariantHandler = this.postCatalogAndVariantHandler.bind(this);
    this.postVariantByIdCatalogHandler = this.postVariantByIdCatalogHandler.bind(this);
    this.putVariantByIdCatalogHandler = this.putVariantByIdCatalogHandler.bind(this);
    this.deleteVariantByIdHandler = this.deleteVariantByIdHandler.bind(this);
    this.deleteCatalogByIdHandler = this.deleteCatalogByIdHandler.bind(this);
    this.getListSampleProductHandler = this.getListSampleProductHandler.bind(this);
    this.putUpdateInventoryRecordHandler = this.putUpdateInventoryRecordHandler.bind(this);
  }

  async postCatalogAndVariantHandler(request, h) {
    try {
      const { product, variant } = request.payload;
      const { id } = request.auth.credentials;
      const data = await this._service.addCatalogAndVariant(product, variant, { userId: id });

      return h.response({
        status: 'success',
        message: 'Catalog dan Varian berhasil ditambahkan',
        data,
      }).code(200);
    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async postVariantByIdCatalogHandler(request, h) {
    try {
      const { product, variant } = request.payload;
      const { id } = request.auth.credentials;
      const data = await this._service.addVariantByIdCatalog(product.id, variant, { userId: id });

      return h.response({
        status: 'success',
        message: 'Catalog dan Varian berhasil ditambahkan',
        data,
      }).code(200);
    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async putVariantByIdCatalogHandler(request, h) {
    try {
      const { idCatalog, idVariant, updatedVariant } = request.payload;
      const { id } = request.auth.credentials;
      const data = await this._service.editVariantByIdCatalog(idCatalog, idVariant, updatedVariant, { userId: id });

      return h.response({
        status: 'success',
        message: 'Varian berhasil diperbarui',
        data,
      }).code(200);

    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async deleteVariantByIdHandler(request, h) {
    try {
      const { idVariant } = request.payload;
      const { id } = request.auth.credentials;
      await this._service.deleteVariantById(idVariant, { userId: id });

      return h.response({
        status: 'success',
        message: 'Varian berhasil dihapus',
      }).code(200);
    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async deleteCatalogByIdHandler(request, h) {
    try {
      const { idCatalog } = request.payload;
      const { id } = request.auth.credentials;
      await this._service.deleteCatalogById(idCatalog, { userId: id });

      return h.response({
        status: 'success',
        message: 'Catalog berhasil dihapus',
      }).code(200);

    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async getAllCatalogAndVariantHandler(request, h) {
    try {
      const data = await this._service.getAllCatalogAndVariant();

      return h.response({
        status: 'success',
        message: 'Catalog dan Varian berhasil didapatkan',
        data
      }).code(200);

    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async getListSampleProductHandler(request, h) {
    try {
      const data = await this._service.getListSampleProduct();

      return h.response({
        status: 'success',
        message: 'List Sample Product berhasil didapatkan',
        data
      }).code(200);

    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }

  async putUpdateInventoryRecordHandler(request, h) {
    try {
      const { variantId, stock } = request.payload;
      const { id } = request.auth.credentials;

      await this._service.updateInventoryRecord(variantId, stock, { userId: id });

      return h.response({
        status: 'success',
        message: 'Inventory record berhasil diperbarui',
      }).code(200);
    } catch (error) {
      if (error instanceof ClientError) {
        const response = h.response({
          status: 'fail',
          message: error.message,
        });
        response.code(error.statusCode);
        return response;
      }

      // Server ERROR!
      const response = h.response({
        status: 'error',
        message: 'Maaf, terjadi kegagalan pada server kami.',
      });
      response.code(500);
      console.error(error);
      return response;
    }
  }
}