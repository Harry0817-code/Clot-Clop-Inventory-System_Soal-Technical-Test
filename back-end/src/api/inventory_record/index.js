import InventoryRecordHandler from './handler.js';
import routes from './routes.js';

export default {
  name: 'inventory_record',
  version: '1.0.0',
  register: async (server, { service, validator }) => {
    const inventoryRecordHandler = new InventoryRecordHandler(service, validator);
    server.route(routes(inventoryRecordHandler));
  }
};
