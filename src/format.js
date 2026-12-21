export function formatNumber(value) {
  const rounded = Math.round(value * 10) / 10;
  if (value !== 0 && rounded === 0) {
    return value.toPrecision(2);
  }
  return String(rounded);
}
