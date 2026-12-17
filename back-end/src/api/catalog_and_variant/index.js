import CatalogAndVariantHandler from './handler.js';
import routes from './routes.js';

export default {
  name: 'catalog',
  version: '1.0.0',
  register: async (server, { service, validator }) => {
    const catalogAndVariantHandler = new CatalogAndVariantHandler(service, validator);
    server.route(routes(catalogAndVariantHandler));
  }
};