export default (handler) => [
  {
    method: 'POST',
    path: '/addInventoryRecord',
    handler: handler.postInventoryRecordHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'GET',
    path: '/getAllActivityInventoryRecord',
    handler: handler.getAllActivityInventoryRecordHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'GET',
    path: '/getAllActivityInventoryRecordForOwner',
    handler: handler.getAllActivityInventoryRecordForOwnerHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  }
];