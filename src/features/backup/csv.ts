type Cell = string | number | null;

function encodeCell(value: Cell) {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  // Quoting alone does not stop spreadsheet applications from evaluating formulas.
  const text = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function serializeCsv(columns: readonly string[], rows: readonly Record<string, Cell>[]) {
  const lines = rows.map(row => columns.map(column => encodeCell(row[column])).join(','));
  return [columns.join(','), ...lines, ''].join('\r\n');
}
