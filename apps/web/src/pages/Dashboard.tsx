import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardCheck,
  Gem,
  Plus,
  RefreshCw,
  Scale,
  ShoppingCart,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { api } from '../lib/api';
import { BackupStatusCard } from '../components/BackupStatusCard';
import { useAuth } from '../lib/auth';
import type { DashboardData } from '../lib/types';
import { fmtMoney, fmtNum, fmtWeight, timeAgo } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionTitle,
  Skeleton,
  StatCard,
} from '../components/ui/primitives';

export default function Dashboard() {
  const { isOwner } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardData>('/dashboard'),
    refetchInterval: 60_000,
  });

  const currency = data?.currency ?? 'LYD';

  return (
    <div className="space-y-5">
      <PageHeader
        title="الرئيسية"
        actions={
          <>
            <Button variant="secondary" icon={RefreshCw} onClick={() => void refetch()} loading={isFetching}>
              تحديث
            </Button>
            <Button variant="secondary" onClick={() => navigate('/items/new')}>إضافة صنف</Button>
            <Button variant="primary" icon={Plus} onClick={() => navigate('/sales/new')}>
              بيع جديد
            </Button>
          </>
        }
      />

      {isError ? (
        <Card className="border-[color-mix(in_oklab,var(--danger)_30%,transparent)] bg-dangersoft">
          <p className="text-sm font-medium text-danger">
            تعذر تحميل لوحة المعلومات: {error instanceof Error ? error.message : 'خطأ غير معروف'}
          </p>
        </Card>
      ) : null}

      {!isLoading && data && !data.prices.ready ? (
        <Card className="border-[color-mix(in_oklab,var(--warning)_35%,transparent)] bg-warningsoft">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning/10 text-warning">
              <TriangleAlert className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">لم يتم إدخال أسعار الذهب بعد</p>
              <p className="mt-0.5 text-xs leading-5 text-muted">
                أدخل سعر الأونصة وسعر الصرف لتتمكن من حساب أسعار الغرام والتقييم اللحظي للمخزون.
              </p>
            </div>
            <Button variant="primary" onClick={() => navigate('/prices')}>
              إدخال الأسعار
            </Button>
          </div>
        </Card>
      ) : null}

      {!isLoading && data?.prices.stale ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[color-mix(in_oklab,var(--warning)_30%,transparent)] bg-warningsoft/70 px-3.5 py-2.5 text-xs text-text">
          <TriangleAlert className="size-4 text-warning" />
          <span className="font-medium">الأسعار متقادمة</span>
          <span className="text-muted">
            آخر تحديث {data.prices.ageHours ? `${data.prices.ageHours} ساعة` : '—'} مضت (الحد{' '}
            {data.prices.staleHours} ساعة).
          </span>
          <Link to="/prices" className="ms-auto font-semibold text-gold hover:underline">
            تحديث الآن
          </Link>
        </div>
      ) : null}

      {isLoading ? <Skeleton className="h-28" /> : data?.table ? (
        <Card>
          <SectionTitle title="سعر الغرام اليوم" action={
            <Link className="text-sm font-semibold text-gold hover:underline" to="/prices">تحديث الأسعار</Link>
          } />
          <div className="mt-4 grid grid-cols-3 gap-y-4 border-t pt-4">
            {data.table.rows.map((row) => (
              <div key={row.karat} className="border-s text-center first:border-0">
                <span className="text-xs font-medium text-muted sm:text-sm">عيار {row.karat}</span>
                <p className="mt-1 text-base font-semibold tabular-nums sm:text-2xl">
                  {fmtMoney(row.pricePerGram)} <span className="block text-xs text-muted sm:inline">{currency}</span>
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="مبيعات اليوم"
          value={
            <>
              {fmtMoney(data?.today.total)} <span className="text-xs font-medium text-muted">{currency}</span>
            </>
          }
          hint={`${fmtNum(data?.today.count)} فاتورة اليوم`}
          icon={ShoppingCart}
          tone="success"
        />
        <StatCard
          label="مبيعات الشهر"
          value={
            <>
              {fmtMoney(data?.month.total)} <span className="text-xs font-medium text-muted">{currency}</span>
            </>
          }
          hint={`${fmtNum(data?.month.count)} فاتورة هذا الشهر`}
          icon={TrendingUp}
          tone="gold"
        />
        <StatCard
          label="قطع متاحة"
          value={fmtNum(data?.inventory.units)}
          hint={`${fmtNum(data?.inventory.items)} صنف · ${fmtWeight(data?.inventory.totalWeight)} غ إجمالي`}
          icon={Gem}
          tone="info"
        />
        <StatCard
          label="وزن الذهب الصافي"
          value={`${fmtWeight(data?.inventory.goldWeight)} غ`}
          hint={`${fmtNum(data?.inventory.soldItems)} صنف مباع`}
          icon={Scale}
          tone="warning"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-0">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <SectionTitle title="آخر المبيعات" />
            <Link
              to="/sales"
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
            >
              الكل
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : data && data.recentSales.length > 0 ? (
            <ul className="divide-y divide-border">
              {data.recentSales.map((sale) => (
                <li key={sale.id}>
                  <Link
                    to={`/sales/${sale.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface2/60"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface2 text-muted">
                      <Wallet className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-text">{sale.invoiceNo}</p>
                      <p className="truncate text-[11px] text-muted">
                        {sale.seller.name} · {timeAgo(sale.createdAt)} · {sale.items.length} صنف
                      </p>
                    </div>
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums text-text">
                      {fmtMoney(sale.total)}
                      <span className="ms-1 text-[10px] font-medium text-muted">{currency}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={ShoppingCart}
              title="لا مبيعات بعد"
              description="ابدأ أول فاتورة بيع من صفحة المبيعات."
              action={
                <Button variant="primary" icon={Plus} onClick={() => navigate('/sales/new')}>
                  بيع جديد
                </Button>
              }
            />
          )}
        </Card>

        <div className="space-y-3">
          <Card>
            <SectionTitle
              title="آخر جرد"
              action={
                <Link to="/stocktake" className="text-xs font-semibold text-gold hover:underline">
                  الجرد
                </Link>
              }
            />
            {data?.lastStocktake ? (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-surface2/50 p-3">
                <span className="grid size-9 place-items-center rounded-xl bg-goldsoft text-gold">
                  <ClipboardCheck className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/stocktake/${data.lastStocktake.id}`}
                    className="text-[13px] font-semibold text-text hover:text-gold"
                  >
                    جرد #{data.lastStocktake.id}
                  </Link>
                  <p className="text-[11px] text-muted">{timeAgo(data.lastStocktake.openedAt)}</p>
                </div>
                <Badge tone={data.lastStocktake.status === 'OPEN' ? 'warning' : 'success'} dot>
                  {data.lastStocktake.status === 'OPEN' ? 'مفتوح' : 'مغلق'}
                </Badge>
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-4 text-center text-xs text-muted">
                لم يُسجَّل أي جرد بعد.
              </p>
            )}
          </Card>

          {isOwner && data?.backup ? <BackupStatusCard summary={data.backup} /> : null}
        </div>
      </div>
    </div>
  );
}
