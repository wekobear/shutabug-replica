import { loadData, type FxRates } from './data'

export const currencies = [
  'USD',
  'GBP',
  'EUR',
  'NGN',
  'ZAR',
  'KES',
  'SAR',
  'CAD',
] as const
export type Currency = (typeof currencies)[number]
export const symbols: Record<Currency, string> = {
  USD: '$',
  GBP: '£',
  EUR: '€',
  NGN: '₦',
  ZAR: 'R',
  KES: 'KSh',
  SAR: 'ر.س',
  CAD: 'CA$',
}
let fx: FxRates
export async function initializeCurrency() {
  fx = await loadData('fx-rates')
}
export function isCurrency(value: unknown): value is Currency {
  return currencies.some((code) => code === value)
}
export function convertPrice(usdCents: number, currency: Currency) {
  const dollars = usdCents / 100
  if (currency === 'USD') return dollars
  const rule = fx.rules[currency]
  if (rule.roundingMode !== 'nearest')
    throw new Error('Unsupported rounding mode')
  return (
    Math.round((dollars * fx.rates[currency]) / rule.roundingIncrement) *
    rule.roundingIncrement
  )
}
export function formatAmount(amount: number, currency: Currency, full = false) {
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: full ? 2 : 0,
    maximumFractionDigits: 2,
  })
  return (
    symbols[currency] +
    (['SAR', 'KES'].includes(currency) ? ' ' : '') +
    formatted
  )
}
export function formatPrice(cents: number, currency: Currency, full = false) {
  return formatAmount(convertPrice(cents, currency), currency, full)
}
