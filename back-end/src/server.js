import 'dotenv/config';

import Hapi from '@hapi/hapi';
import Jwt from '@hapi/jwt';

// Token Manager
import TokenManager from './tokenize/TokenManager.js';

// User
import User from './api/user/index.js';
import UserService from './services/UserService.js';
import UserValidator from './validator/user/index.js';

// Authentication
import Authentication from './api/auth/index.js';
import AuthenticationService from './services/AuthenticationService.js';
import AuthenticationValidator from './validator/auth/index.js';

// Catalog Dan Variant
import CatalogAndVariant from './api/catalog_and_variant/index.js';
import CatalogAndVariantService from './services/CatalogAndVariantService.js';
import CatalogAndVariantValidator from './validator/catalog_and_variant/index.js';

// Inventory Record
import InventoryRecord from './api/inventory_record/index.js';
import InventoryRecordService from './services/InventoryRecordService.js';
import InventoryRecordValidator from './validator/inventory_record/index.js';

const init = async () => {
  const authenticationService = new AuthenticationService();
  const userService = new UserService();
  const catalogAndVariantService = new CatalogAndVariantService();
  const inventoryRecordService = new InventoryRecordService();

  const server = Hapi.server({
    port: process.env.PORT || 3000,
    host: 'localhost',
    routes: {
      cors: {
        origin: ['*'],
        additionalExposedHeaders: ['cache-Control', 'Content-Length', 'X-Requested-With', 'accept', 'origin', 'authorization', 'content-type']
      }
    }
  });

  await server.register([{ plugin: Jwt }]);

  server.auth.strategy('ClotClopInventory_JWT', 'jwt', {
    keys: process.env.ACCESS_TOKEN_KEY,
    verify: {
      aud: false,
      iss: false,
      sub: false,
      maxAgeSec: Number(process.env.ACCESS_TOKEN_AGE)
    },
    validate: (artifacts) => ({
      isValid: true,
      credentials: {
        id: artifacts.decoded.payload.id
      }
    })
  });

  await server.register([
    {
      plugin: User,
      options: {
        service: userService,
        validator: UserValidator
      }
    },
    {
      plugin: Authentication,
      options: {
        authenticationService,
        userService,
        tokenManager: TokenManager,
        validator: AuthenticationValidator
      }
    },
    {
      plugin: CatalogAndVariant,
      options: {
        service: catalogAndVariantService,
        validator: CatalogAndVariantValidator,
      }
    },
    {
      plugin: InventoryRecord,
      options: {
        service: inventoryRecordService,
        validator: InventoryRecordValidator,
      }
    }
  ]);

  console.log('🚀 Port yang akan digunakan:', process.env.PORT);
  await server.start();
  console.log(`Server is running on ${server.info.uri}`);

  server.table().forEach((route) => {
    console.log(`➡️  ${route.method.toUpperCase()} ${route.path}`);
  });
}

init();