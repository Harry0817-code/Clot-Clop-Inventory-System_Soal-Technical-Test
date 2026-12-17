import ClientError from '../../exceptions/ClientError.js'

export default class UserHandler {
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;

    this.getDemoAccountHandler = this.getDemoAccountHandler.bind(this);
    this.getLoggedUserHandler = this.getLoggedUserHandler.bind(this);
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