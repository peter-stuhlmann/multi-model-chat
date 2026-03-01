export type Currency = 'USD' | 'EUR' | 'GBP';

interface CurrencyConfig {
  symbol: string;
  rate: number; // How many of this currency per 1 USD
}

export const CURRENCIES: Record<Currency, CurrencyConfig> = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  GBP: { symbol: '£', rate: 0.79 },
};

/** Convert a USD amount to the target currency and format for display. */
export function formatCurrency(
  amountUsd: number,
  currency: Currency,
  decimals: number = 2
): string {
  const { symbol, rate } = CURRENCIES[currency];
  return `${symbol}${(amountUsd * rate).toFixed(decimals)}`;
}

/** Value of 1 minor unit (cent/eurocent/penny) in USD. */
export function getMinorUnitValue(currency: Currency): number {
  return 0.01 / CURRENCIES[currency].rate;
}

/** Value of 1 major unit (dollar/euro/pound) in USD. */
export function getMajorUnitValue(currency: Currency): number {
  return 1 / CURRENCIES[currency].rate;
}

/** USD threshold above which to show "per major unit" tooltip (≈ 2 minor units). */
export function getMinorThreshold(currency: Currency): number {
  return 0.02 / CURRENCIES[currency].rate;
}
