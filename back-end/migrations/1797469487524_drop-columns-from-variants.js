
export const up = (pgm) => {
  pgm.dropColumns('variants', [
    'reason',
    'updated_at',
    'update_by_user_id',
    'type',
  ]);
};

export const down = (pgm) => {
  pgm.addColumns('variants', {
    reason: {
      type: 'varchar(255)',
      notNull: false,
    },
    updated_at: {
      type: 'timestamp',
      notNull: false,
    },
    update_by_user_id: {
      type: 'varchar(50)',
      notNull: false,
      references: '"users"',
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    },
    type: {
      type: 'varchar(50)',
      notNull: false,
    },
  });
};
