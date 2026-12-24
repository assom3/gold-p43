import { Router } from 'express';
import { visibleSale } from '../lib/sale-visibility.js';
import { prisma } from '../db.js';
import { ah, ok } from '../lib/http.js';
import { activeKarats, getCurrentPrices } from '../lib/prices.js';
import { buildPriceTable, Decimal, toWeight } from '@gold/pricing';
import { getBackupSummary } from '../lib/backup.js';

export const dashboardRouter = Router();

dashboardRouter.get(
  '/',
  ah(async (req, res) => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      prices,
      setting,
      sales,
      availableItems,
      soldItems,
      recentSales,
      karats,
      lastStocktake,
      backup,
    ] = await Promise.all([
      getCurrentPrices(),
      prisma.setting.findUnique({ where: { id: 1 } }),
      prisma.sale.findMany({
        where: { status: 'COMPLETED', createdAt: { gte: startOfMonth } },
        select: { total: true, createdAt: true },
      }),
      prisma.item.findMany({
        where: { status: 'AVAILABLE' },
        select: { quantity: true, totalWeight: true, netGoldWeight: true },
      }),
      prisma.item.count({ where: { status: 'SOLD' } }),
      prisma.sale.findMany({
        where: { status: 'COMPLETED' },
        include: {
          seller: { select: { name: true } },
          items: { include: { item: { select: { code: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      activeKarats(),
      prisma.stocktake.findFirst({ orderBy: { openedAt: 'desc' } }),
      // حالة النسخ الاحتياطي للمالك فقط
      req.user?.role === 'OWNER' ? getBackupSummary() : Promise.resolve(null),
    ]);

    // الجمع في Decimal يتجنّب تحويل مبالغ SQLite إلى أعداد عائمة.
    let monthTotal = new Decimal(0);
    let todayTotal = new Decimal(0);
    let todayCount = 0;
    for (const sale of sales) {
      monthTotal = monthTotal.plus(sale.total);
      if (sale.createdAt >= startOfDay) {
        todayTotal = todayTotal.plus(sale.total);
        todayCount++;
      }
    }

    let units = 0;
    let totalWeight = new Decimal(0);
    let goldWeight = new Decimal(0);
    for (const item of availableItems) {
      units += item.quantity;
      totalWeight = totalWeight.plus(new Decimal(item.totalWeight).times(item.quantity));
      goldWeight = goldWeight.plus(new Decimal(item.netGoldWeight).times(item.quantity));
    }

    const table =
      prices.ounce && prices.fx
        ? buildPriceTable(prices.ounce.value, prices.fx.value, karats)
        : null;

    const showCost = req.user?.role === 'OWNER' || setting?.showCostToSeller === true;
    return ok(res, {
      shopName: setting?.shopName ?? 'محل الذهب',
      currency: setting?.currency ?? 'LYD',
      prices,
      table,
      today: { count: todayCount, total: todayTotal.toNumber() },
      month: { count: sales.length, total: monthTotal.toNumber() },
      inventory: {
        items: availableItems.length,
        units,
        totalWeight: toWeight(totalWeight),
        goldWeight: toWeight(goldWeight),
        soldItems,
      },
      recentSales: recentSales.map((sale) => visibleSale(sale, showCost)),
      lastStocktake,
      backup,
      user: req.user,
    });
  }),
);
