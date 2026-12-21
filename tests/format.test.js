import { formatNumber } from '../src/format.js';

test('малый остаток здоровья и его изменение отличимы от нуля', () => {
  expect(formatNumber(0)).toBe('0');
  expect(formatNumber(0.01926)).toBe('0.019');
  expect(formatNumber(-0.01926)).toBe('-0.019');
  expect(formatNumber(12.345)).toBe('12.3');
});
