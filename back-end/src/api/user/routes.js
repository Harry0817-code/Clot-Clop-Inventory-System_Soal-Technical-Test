export default (handler) => [
  {
    method: 'POST',
    path: '/registerDemoAccount',
    handler: handler.postUserHandler,
    options: {
      auth: false,
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'GET',
    path: '/demoAccount',
    handler: handler.getDemoAccountHandler,
    options: {
      auth: false,
      cors: {
        origin: ['*']
      }
    }
  },
  {
    method: 'GET',
    path: '/user/me',
    handler: handler.getLoggedUserHandler,
    options: {
      auth: 'ClotClopInventory_JWT',
      cors: {
        origin: ['*']
      }
    }
  }
];