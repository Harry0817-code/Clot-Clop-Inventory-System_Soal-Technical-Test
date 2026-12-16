export const up = (pgm) => {
  pgm.addColumns('variants', {
    type: {
      type: 'varchar(50)',
      notNull: false,
    }
  });
};

export const down = (pgm) => {
  pgm.dropColumns('variants', [
    'type',
  ]);
};