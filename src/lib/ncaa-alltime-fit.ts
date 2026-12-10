export const ALL_TIME_MIN_ROW_PX = 11;
export const ALL_TIME_MAX_COLS = 5;
export const ALL_TIME_DECADE_HIDE_AFTER = 16;

export function allTimeColumnPlan(
  rowCount: number,
  availableHeight: number,
  minRow = ALL_TIME_MIN_ROW_PX,
  maxCols = ALL_TIME_MAX_COLS,
) {
  if (rowCount <= 0 || availableHeight <= 0) {
    return { cols: 1, rowsPerCol: Math.max(1, rowCount), columnWidthRem: 18 };
  }
  const cols = Math.min(maxCols, Math.max(1, Math.ceil((rowCount * minRow) / availableHeight)));
  return {
    cols,
    rowsPerCol: Math.ceil(rowCount / cols),
    columnWidthRem: cols === 1 ? 18 : Math.min(42, Math.max(20, cols * 8.2 + 2)),
  };
}
