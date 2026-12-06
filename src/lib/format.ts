/** Format a number with commas and a fixed number of decimals, e.g. 1,234.56 */
export function fmt(value: number, decimals = 2): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
