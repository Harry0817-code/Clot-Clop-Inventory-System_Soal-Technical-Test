export const up = (pgm) => {
  pgm.createTable('variants', {
    id: {
      type: 'varchar(50)',
      primaryKey: true,
    },
    catalog_id: {
      type: 'varchar(50)',
      notNull: true,
      references: 'catalogs(id)',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    sku: {
      type: 'varchar(100)',
      notNull: true,
      unique: true,
    },
    color: {
      type: 'varchar(50)',
      notNull: true,
    },
    size: {
      type: 'varchar(50)',
      notNull: true,
    },
    stock: {
      type: 'integer',
      notNull: true,
      default: 0,
    },
    created_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('current_timestamp'),
    },
  });
};

export const down = (pgm) => {
  pgm.dropTable('variants');
};