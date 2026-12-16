export const up = (pgm) => {
  pgm.addColumns('catalogs', {
    user_id: {
      type: 'varchar(50)',
      notNull: true,
      references: 'users',
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  });
};

export const down = (pgm) => {
  pgm.dropColumns('catalogs', ['user_id']);
};