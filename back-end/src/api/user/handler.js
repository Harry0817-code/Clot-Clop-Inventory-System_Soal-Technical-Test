import ClientError from '../../exceptions/ClientError.js'

export default class UserHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;

    this.postUserHandler = this.postUserHandler.bind(this);
    this.getDemoAccountHandler = this.getDemoAccountHandler.bind(this);
    this.getLoggedUserHandler = this.getLoggedUserHandler.bind(this);
  }

  async postUserHandler(request, h) {
    try {
      const DEMO_ACCOUNTS = [
        {
          fullname: 'Rina Kusuma',
          role: 'staff',
          email: 'rina@clotclop.com',
          password: 'staffrina',
        },
        {
          fullname: 'Budi Rahmat',
          role: 'staff',
          email: 'budi@clotclop.com',
          password: 'staffbudi',
        },
        {
          fullname: 'Andi Wijaya',
          role: 'admin',
          email: 'admin@clotclop.com',
          password: 'admin',
        },
        {
          fullname: 'Hendra Pratama',
          role: 'owner',
          email: 'owner@clotclop.com',
          password: 'owner',
        },
      ];

      const data = await this._service.addUsers(DEMO_ACCOUNTS);

      return h.response({
        status: 'success',
        message: 'Pengguna berhasil ditambahkan',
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

  async getDemoAccountHandler(request, h) {
    try {
      const data = await this._service.getDemoAccount();

      return h.response({
        status: 'success',
        message: 'Demo Akun berhasil didapatkan',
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

  async getLoggedUserHandler(request, h) {
    try {
      const { id } = request.auth.credentials;
      const data = await this._service.getLoggedUsers(id);

      return h.response({
        status: 'success',
        message: 'Pengguna berhasil didapatkan',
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
}