import ClientError from '../../exceptions/ClientError.js'

export default class InventoryRecordHandler {
  constructor(service) {
    this._service = service;

    this.postInventoryRecordHandler = this.postInventoryRecordHandler.bind(this);
    this.getAllActivityInventoryRecordHandler = this.getAllActivityInventoryRecordHandler.bind(this);
    this.getAllActivityInventoryRecordForOwnerHandler = this.getAllActivityInventoryRecordForOwnerHandler.bind(this);
  }

  async postInventoryRecordHandler(request, h) {
    try {
      const { record } = request.payload;
      const { id } = request.auth.credentials;
      const data = await this._service.addInventoryRecord(record, { userId: id });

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