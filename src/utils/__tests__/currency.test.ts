import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  getMinorUnitValue,
  getMajorUnitValue,
  getMinorThreshold,
} from '../currency';

describe('currency', () => {
  describe('formatCurrency', () => {
    it('formats USD correctly', () => {
      expect(formatCurrency(1, 'USD')).toBe('$1.00');
    });

    it('formats EUR correctly', () => {
      expect(formatCurrency(1, 'EUR')).toBe('€0.92');
    });

    it('formats GBP correctly', () => {
      expect(formatCurrency(1, 'GBP')).toBe('£0.79');
    });

    it('formats with custom decimals', () => {
      expect(formatCurrency(1.5, 'USD', 4)).toBe('$1.5000');
    });
  });

  describe('getMinorUnitValue', () => {
    it('returns 0.01 for USD', () => {
      expect(getMinorUnitValue('USD')).toBe(0.01);
    });

    it('returns 0.01 / 0.92 for EUR', () => {
      expect(getMinorUnitValue('EUR')).toBe(0.01 / 0.92);
    });
  });

  describe('getMajorUnitValue', () => {
    it('returns 1 for USD', () => {
      expect(getMajorUnitValue('USD')).toBe(1);
    });

    it('returns 1 / 0.92 for EUR', () => {
      expect(getMajorUnitValue('EUR')).toBe(1 / 0.92);
    });
  });

  describe('getMinorThreshold', () => {
    it('returns 0.02 for USD', () => {
      expect(getMinorThreshold('USD')).toBe(0.02);
    });
  });
});
