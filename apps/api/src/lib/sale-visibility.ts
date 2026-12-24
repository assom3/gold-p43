import type { Role, SaleItem } from '@prisma/client';
import { prisma } from '../db.js';

export async function canViewSaleCost(role: Role) {
  if (role === 'OWNER') return true;
  const setting = await prisma.setting.findUnique({ where: { id: 1 }, select: { showCostToSeller: true } });
  return setting?.showCostToSeller === true;
}

export function visibleSale(sale: { items: SaleItem[] }, showCost: boolean) {
  if (showCost) return sale;
  return {
    ...sale,
    items: sale.items.map(({ unitCostDinar, ...line }) => line),
  };
}
