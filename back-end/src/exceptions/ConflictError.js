import ClientError from './ClientError.js';

// details (opsional): data tambahan untuk client, mis. ID data yang sudah ada
class ConflictError extends ClientError {
  constructor(message, details = null) {
    super(message, 409);
    this.name = 'ConflictError';
    this.details = details;
  }
}

export default ConflictError;
