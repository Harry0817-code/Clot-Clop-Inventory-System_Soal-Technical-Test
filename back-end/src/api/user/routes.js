// Akun demo dibuat lewat seeder (npm run seed), bukan lewat endpoint publik.
export default (handler) => [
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