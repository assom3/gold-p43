import { Decimal } from '@gold/pricing';
import { badRequest } from './errors.js';

// SQLite لا يفرض خانات DECIMAL. نطبّق حدود العمود عند الحفظ فقط.
function fixed(value: number, precision: number, scale: number): string {
  const rounded = new Decimal(value).toDecimalPlaces(scale, Decimal.ROUND_HALF_UP);
  if (!rounded.isFinite() || rounded.abs().gte(10 ** (precision - scale))) {
    throw badRequest('القيمة خارج النطاق المسموح به');
  }
  return rounded.toFixed(scale);
}

export const money = (value: number) => fixed(value, 14, 2);
export const grams = (value: number) => fixed(value, 10, 3);
export const profit = (value: number) => fixed(value, 10, 2);
export const rate = (value: number) => fixed(value, 14, 6);
export const quoteValue = (value: number) => fixed(value, 16, 6);
export const stonePrice = (value?: number | null) => value == null ? null : fixed(value, 12, 2);
export const gramPrice = (value: number | null) => value == null ? null : fixed(value, 14, 4);

const numericFields = new Set([
  'totalWeight', 'stoneWeight', 'inlaysWeight', 'netGoldWeight', 'weight', 'stonePrice',
  'purchaseGramPrice', 'purchasePrice', 'purchaseFxRate', 'purchaseCostDinar', 'profitValue',
  'total', 'fxRate', 'unitPrice', 'lineTotal', 'unitCostDinar', 'expectedWeight',
  'countedWeight', 'weightDiff', 'valueAtOpen', 'autoValue', 'manualValue',
]);

export function isDecimalField(key: string, row: Record<string, unknown>) {
  if (key !== 'value') return numericFields.has(key);
  // قيمة القوائم تبقى نصاً، حتى لو كان العيار مكتوباً بالأرقام.
  return row.type === 'FX' || row.type === 'OUNCE' || 'fetchedAt' in row;
}
