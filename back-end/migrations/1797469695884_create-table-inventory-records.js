
export const up = (pgm) => {
  pgm.createTable('inventory_records', {
    id: {
      type: 'varchar(50)',
      primaryKey: true,
    },
    variant_id: {
      type: 'varchar(50)',
      notNull: true,
      references: '"variants"',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    recorded_by: {
      type: 'varchar(50)',
      notNull: true,
      references: '"users"',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    record_type: {
      type: 'varchar(50)',
      notNull: true,
    },
    source_or_destination: {
      type: 'varchar(255)',
      notNull: true,
    },
    quantity: {
      type: 'integer',
      notNull: true,
    },
    updated_at: {
      type: 'timestamp',
      notNull: true,
      default: pgm.func('CURRENT_TIMESTAMP'),
    },
  });
};

export const down = (pgm) => {
  pgm.dropTable('inventory_records');
};
