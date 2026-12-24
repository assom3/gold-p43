import { PricingError } from './errors.js';
import { gramPriceForKarat } from './karat.js';
import { computeWeights } from './engine.js';
import { Decimal, toDecimal, toMoney, toWeight, type Numeric } from './money.js';
import type { WeightBasis } from './types.js';

export interface GramPurchase {
  /** إجمالي القطعة بعملة الشراء = سعر الغرام × وزن الذهب الصافي، مقرّب لخانتين */
  total: number;
  /** الإجمالي بالعملة المحلية = total × سعر الصرف، مقرّب لخانتين */
  costLocal: number;
}

// نقرّب إجمالي الشراء قبل تحويله للعملة المحلية.
export function purchaseFromGramPrice(gramPrice: Numeric, netGoldWeight: Numeric, fxRate: Numeric): GramPurchase {
  const gram = toDecimal(gramPrice);
  const weight = toDecimal(netGoldWeight);
  const rate = toDecimal(fxRate);
  if (gram.lt(0)) throw new PricingError('INVALID_NUMBER', 'سعر الغرام لا يمكن أن يكون سالباً');
  if (weight.lt(0)) throw new PricingError('WEIGHT_NEGATIVE', 'الوزن لا يمكن أن يكون سالباً');
  if (rate.lte(0)) throw new PricingError('FX_INVALID', 'سعر الصرف يجب أن يكون أكبر من صفر');

  const total = gram.times(weight).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  return { total: total.toNumber(), costLocal: toMoney(total.times(rate)) };
}

/** تحويل مبلغ بعملة الشراء إلى العملة المحلية، مقرّباً لخانتين */
export function convertToLocal(amount: Numeric, fxRate: Numeric): number {
  return toMoney(toDecimal(amount).times(toDecimal(fxRate)));
}

export interface InvoiceLineInput {
  unitPrice: Numeric;
  quantity: number;
}

export interface InvoiceLineTotals {
  /** سعر الوحدة مقرّباً لخانتين (هو ما يُحفظ في Decimal(14,2)) */
  unitPrice: number;
  quantity: number;
  /** unitPrice × quantity مقرّباً لخانتين */
  lineTotal: number;
}

export interface InvoiceTotals {
  lines: InvoiceLineTotals[];
  /** مجموع إجماليات السطور — يطابق دائماً ما يظهر في الإيصال */
  total: number;
}

// نقرّب سعر الوحدة أولاً حتى يطابق المجموع سطور الإيصال.
// توثيق المساعدة: استُخدم الذكاء الاصطناعي في تطوير الحساب العشري لهذه الدالة (c56ae0a).
export function computeInvoiceTotals(lines: InvoiceLineInput[]): InvoiceTotals {
  let total = new Decimal(0);
  const out = lines.map((line) => {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      throw new PricingError('INVALID_NUMBER', 'الكمية يجب أن تكون عدداً صحيحاً موجباً');
    }
    const unit = toDecimal(line.unitPrice).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const lineTotal = unit.times(line.quantity).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    total = total.plus(lineTotal);
    return { unitPrice: unit.toNumber(), quantity: line.quantity, lineTotal: lineTotal.toNumber() };
  });
  return { lines: out, total: total.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber() };
}

export interface ComponentWeightsInput {
  weight: Numeric;
  stoneWeight?: Numeric | null;
  inlaysWeight?: Numeric | null;
}

export interface WeightTotals {
  totalWeight: number;
  stoneWeight: number;
  inlaysWeight: number;
  netGoldWeight: number;
}

/** تجميع أوزان مكونات الطقم (D-10) بدقة ثلاث خانات */
export function sumComponentWeights(components: ComponentWeightsInput[]): WeightTotals {
  let total = new Decimal(0);
  let stone = new Decimal(0);
  let inlays = new Decimal(0);
  for (const c of components) {
    total = total.plus(toDecimal(c.weight));
    stone = stone.plus(toDecimal(c.stoneWeight ?? 0));
    inlays = inlays.plus(toDecimal(c.inlaysWeight ?? 0));
  }
  return {
    totalWeight: toWeight(total),
    stoneWeight: toWeight(stone),
    inlaysWeight: toWeight(inlays),
    netGoldWeight: toWeight(total.minus(stone).minus(inlays)),
  };
}

export interface SetComponentInput {
  karat: number;
  weight: Numeric;
  stoneWeight?: Numeric | null;
  inlaysWeight?: Numeric | null;
  stonePrice?: Numeric | null;
}

export interface SetValue {
  /** قيمة الذهب لكل المكونات (كل مكوّن بعياره) — قيمة عشرية كاملة بلا تقريب */
  goldValue: Decimal;
  /** مجموع أسعار الأحجار الخاصة */
  stoneValue: Decimal;
  /** مجموع أوزان أساس الاحتساب للمكونات */
  basisWeight: Decimal;
  /** مجموع وزن الذهب الصافي */
  netGoldWeight: Decimal;
  /** عدد المكونات ذات الوزن الموجب (لأساس الربح PIECE) */
  pieceCount: number;
}

// نحسب كل مكوّن بعياره ووزن أساسه.
export function computeSetValue(
  components: SetComponentInput[],
  ounceUsd: Numeric,
  fxRate: Numeric,
  basis: WeightBasis,
): SetValue {
  let gold = new Decimal(0);
  let stone = new Decimal(0);
  let basisWeight = new Decimal(0);
  let netGold = new Decimal(0);
  let pieceCount = 0;

  for (const c of components) {
    if (!toDecimal(c.weight).gt(0)) continue;
    const stonePrice =
      c.stonePrice === null || c.stonePrice === undefined ? null : toDecimal(c.stonePrice);
    if (stonePrice !== null && stonePrice.lt(0)) {
      throw new PricingError('INVALID_NUMBER', 'سعر الحجر لا يمكن أن يكون سالباً');
    }
    const hasPrice = stonePrice !== null && stonePrice.gt(0);
    const w = computeWeights({
      totalWeight: toDecimal(c.weight).toNumber(),
      stoneWeight: toDecimal(c.stoneWeight ?? 0).toNumber(),
      inlaysWeight: toDecimal(c.inlaysWeight ?? 0).toNumber(),
      basis,
      stoneHasPrice: hasPrice,
    });
    const bw = new Decimal(w.basisWeight);
    gold = gold.plus(bw.times(gramPriceForKarat(ounceUsd, fxRate, c.karat)));
    if (hasPrice) stone = stone.plus(stonePrice!);
    basisWeight = basisWeight.plus(bw);
    netGold = netGold.plus(new Decimal(w.netGold));
    pieceCount += 1;
  }

  return { goldValue: gold, stoneValue: stone, basisWeight, netGoldWeight: netGold, pieceCount };
}
