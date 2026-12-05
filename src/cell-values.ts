export function cellValueFontSize(cell: number): number {
  if (!Number.isFinite(cell) || cell < 9) {
    return 0;
  }
  if (cell < 14) {
    return Math.max(6, Math.min(8, Math.floor(cell * 0.72)));
  }
  return Math.max(9, Math.min(13, Math.floor(cell * 0.48)));
}

export function cellValueFractionDigits(span: number, cell: number): number {
  if (!Number.isFinite(cell) || cell < 18) {
    return 0;
  }
  return span < 1 ? 2 : span < 20 ? 1 : 0;
}
