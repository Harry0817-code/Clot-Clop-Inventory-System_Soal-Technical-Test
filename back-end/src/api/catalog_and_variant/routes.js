export default (handler) => [
  {
    method: 'POST',
    path: '/addCatalogAndVariant',
    handler: handler.postCatalogAndVariantHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'POST',
    path: '/addVariantByIdCatalog',
    handler: handler.postVariantByIdCatalogHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'PUT',
    path: '/editVariantByIdCatalog',
    handler: handler.putVariantByIdCatalogHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'DELETE',
    path: '/deleteVariantById',
    handler: handler.deleteVariantByIdHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'DELETE',
    path: '/deleteCatalogById',
    handler: handler.deleteCatalogByIdHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'GET',
    path: '/allCatalogAndVariant',
    handler: handler.getAllCatalogAndVariantHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'GET',
    path: '/getListSampleProduct',
    handler: handler.getListSampleProductHandler,
    options: {
      auth: false,
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'PUT',
    path: '/updateInventoryRecord',
    handler: handler.putUpdateInventoryRecordHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  }
];