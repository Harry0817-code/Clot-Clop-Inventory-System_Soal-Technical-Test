export const up = (pgm) => {
  pgm.addColumns('variants', {
    updated_at: {
      type: 'timestamp',
      notNull: false,
    },
    reason: {
      type: 'text',
      notNull: false,
    },
    update_by_user_id: {
      type: 'varchar(50)',
      notNull: false,
      references: '"users"(id)',
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    },
  });
};

export const down = (pgm) => {
  pgm.dropColumns('variants', [
    'updated_at',
    'reason',
    'update_by_user_id',
  ]);
};