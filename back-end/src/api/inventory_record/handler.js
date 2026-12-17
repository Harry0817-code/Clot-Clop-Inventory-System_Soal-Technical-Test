import ClientError from '../../exceptions/ClientError.js'

export default class InventoryRecordHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;

    this.postInventoryRecordHandler = this.postInventoryRecordHandler.bind(this);
    this.getAllActivityInventoryRecordHandler = this.getAllActivityInventoryRecordHandler.bind(this);
    this.getAllActivityInventoryRecordForOwnerHandler = this.getAllActivityInventoryRecordForOwnerHandler.bind(this);
  }

  async postInventoryRecordHandler(request, h) {
    try {
      const movement = this._validator.validateStockMovementPayload(request.payload?.record);
      const { id } = request.auth.credentials;
      const data = await this._service.addStockMovement(movement, { userId: id });

      return h.response({
        status: 'success',
        message: 'Pergerakan stok berhasil dicatat',
        data,
      }).code(201);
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

  async getAllActivityInventoryRecordHandler(request, h) {
    try {
      const { id } = request.auth.credentials;
      const data = await this._service.getAllActivityInventoryRecord({ userId: id });

      return h.response({
        status: 'success',
        message: 'Daftar aktivitas inventaris berhasil diambil',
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

  async getAllActivityInventoryRecordForOwnerHandler(request, h) {
    try {
      const { id } = request.auth.credentials;
      const data = await this._service.getAllActivityInventoryRecordForOwner({ userId: id });

      return h.response({
        status: 'success',
        message: 'Daftar aktivitas inventaris berhasil diambil',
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
}