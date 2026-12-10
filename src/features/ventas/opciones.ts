export const options = <T extends { id: string }>(rows: T[], label: (row: T) => string) => [
  { value: '', label: 'Seleccionar' },
  ...rows.map(row => ({ value: row.id, label: label(row) })),
];
