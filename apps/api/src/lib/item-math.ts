import {
  computeWeights,
  convertToLocal,
  purchaseFromGramPrice,
} from '@gold/pricing';

/** وزن الذهب الصافي لقطعة واحدة — مع التحقق من صحة الأوزان */
export function pieceNetGold(totalWeight: number, stoneWeight = 0, inlaysWeight = 0): number {
  return computeWeights({ totalWeight, stoneWeight, inlaysWeight, basis: 'NET_GOLD' }).netGold;
}

/** سعر الشراء موحّد بالعملة المحلية (D-05) */
export function purchaseCostDinar(
  price: number,
  currency: string,
  fxRate: number,
  localCurrency: string,
): number {
  return convertToLocal(price, currency === localCurrency ? 1 : fxRate);
}

export interface GramPurchaseTotals {
  /** إجمالي القطعة بعملة الشراء = سعر الغرام × وزن الذهب الصافي */
  total: number;
  /** سعر الصرف المستعمل (1 للعملة المحلية) */
  fxRate: number;
  /** الإجمالي بالعملة المحلية */
  costDinar: number;
}

/** حساب الشراء من سعر الغرام — الطريقة المعتمدة عند الشراء من محلات الجملة */
export function purchaseFromGram(
  gramPrice: number,
  netGoldWeight: number,
  currency: string,
  fxRate: number,
  localCurrency: string,
): GramPurchaseTotals {
  const rate = currency === localCurrency ? 1 : Number(fxRate);
  const calc = purchaseFromGramPrice(gramPrice, netGoldWeight, rate);
  return { total: calc.total, fxRate: rate, costDinar: calc.costLocal };
}
