import { describe, expect, it } from 'vitest';
import { monthRanges } from '../../lib/revir-summary';

describe('section summary', () => {
  it('writes month lists as compact ranges in the reader language', () => {
    expect(monthRanges([4, 5, 6, 9, 10], 'sl')).toBe('april–junij, september–oktober');
    expect(monthRanges([12, 1, 2], 'en')).toBe('January–February, December');
    expect(monthRanges([7], 'de')).toBe('Juli');
  });
});
