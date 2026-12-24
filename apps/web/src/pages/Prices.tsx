import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  Coins,
  History,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';
import { buildPriceTable } from '@gold/pricing';
import { useSettings, useLookup } from '../lib/queries';
import { api, qs } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { Paged, PriceTableView, PriceUpdate } from '../lib/types';
import { fmtDateTime, fmtMoney, timeAgo } from '../lib/format';
import { useToast } from '../components/ui/toast';
import {
  Badge,
  Button,
  Card,
  Field,
  NumberInput,
  PageHeader,
  SectionTitle,
  Skeleton,
  Tabs,
} from '../components/ui/primitives';
import { DataTable, Pagination, type Column } from '../components/ui/data-table';
import { FxRatesPanel } from '../components/FxRatesPanel';

type HistoryFilter = 'ALL' | 'OUNCE' | 'FX';

export default function Prices() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { isOwner } = useAuth();

  const { data: view, isLoading } = useQuery({
    queryKey: ['prices', 'table'],
    queryFn: () => api.get<PriceTableView>('/prices/table'),
    // يتبع الفاصل الذي يضبطه الخادم — التحديث التلقائي يُشغَّل من هناك
    refetchInterval: (query) => {
      const data = query.state.data as PriceTableView | undefined;
      const ounceProvider = data?.providers?.ounce;
      if (!ounceProvider?.autoRefresh || ounceProvider.refreshMinutes <= 0) return false;
      return Math.max(60_000, ounceProvider.refreshMinutes * 60_000);
    },
  });

  const settings = useSettings();

  const karatLookups = useLookup('KARAT');

  const karats = useMemo(() => {
    const list = (karatLookups ?? [])
      .map((l) => Number(l.value))
      .filter((k) => Number.isFinite(k) && k > 0);
    return list.length > 0 ? list : [18, 21, 24];
  }, [karatLookups]);

  // نعرض السعر المعتمد ما لم يكن المستخدم يكتب قيمة جديدة.
  const [ounceDraft, setOunceDraft] = useState<number | ''>();
  const [fxDraft, setFxDraft] = useState<number | ''>();
  const current = view?.current;
  const ounce = ounceDraft ?? current?.ounce?.value ?? '';
  const fx = fxDraft ?? current?.fx?.value ?? '';

  const preview = useMemo(() => {
    if (typeof ounce !== 'number' || typeof fx !== 'number' || ounce <= 0 || fx <= 0) return null;
    try {
      return buildPriceTable(ounce, fx, karats);
    } catch {
      return null;
    }
  }, [ounce, fx, karats]);

  const currency = settings?.currency ?? 'LYD';
  const provider = view?.providers?.ounce;
  const ounceChanged = typeof ounce === 'number' && ounce > 0 && ounce !== current?.ounce?.value;
  const fxChanged = typeof fx === 'number' && fx > 0 && fx !== current?.fx?.value;

  const invalidatePrices = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['prices'] }),
      queryClient.invalidateQueries({ queryKey: ['fx'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['inventory'] }),
      queryClient.invalidateQueries({ queryKey: ['reports'] }),
    ]);
  };

  const saveOunce = useMutation({
    mutationFn: (value: number) => api.post<PriceUpdate>('/prices', { type: 'OUNCE', value }),
    onSuccess: async (_, saved) => {
      toast.success('تم حفظ سعر الأونصة');
      await invalidatePrices();
      setOunceDraft(draft => draft === saved ? undefined : draft);
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذر حفظ السعر'),
  });

  const fetchOunce = useMutation({
    mutationFn: () => api.post('/prices/refresh-ounce'),
    onSuccess: async () => {
      toast.success('تم تحديث سعر الأونصة');
      await invalidatePrices();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذر جلب سعر الأونصة'),
  });

  const saveFx = useMutation({
    mutationFn: (value: number) => api.post<PriceUpdate>('/prices', { type: 'FX', value }),
    onSuccess: async (_, saved) => {
      toast.success('تم حفظ سعر الصرف');
      await invalidatePrices();
      setFxDraft(draft => draft === saved ? undefined : draft);
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذر حفظ السعر'),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="أسعار الذهب"
        actions={
          <Button variant="secondary" icon={RefreshCw} onClick={() => void invalidatePrices()}>
            إعادة تحميل
          </Button>
        }
      />

      {current?.stale ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[color-mix(in_oklab,var(--warning)_30%,transparent)] bg-warningsoft px-3.5 py-2.5 text-xs text-text">
          <TriangleAlert className="size-4 text-warning" />
          <span className="font-semibold">تنبيه: الأسعار متقادمة</span>
          <span className="text-muted">
            الحد المسموح {current.staleHours} ساعة.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
        <Card>
          <SectionTitle
            title="تحديث الأسعار"
            action={isOwner && provider?.configured ? (
              <Button size="sm" variant="soft" icon={RefreshCw} loading={fetchOunce.isPending}
                disabled={ounceDraft !== undefined || saveOunce.isPending}
                onClick={() => fetchOunce.mutate()}>
                جلب الأونصة
              </Button>
            ) : null}
          />

          {isOwner && provider && !provider.configured && (
            <p className="mt-2 text-xs text-muted">جلب الأونصة يحتاج مفتاح الخادم. أدخل السعر يدوياً.</p>
          )}
          <div className="mt-4 space-y-4">
            <Field
              label="سعر أونصة الذهب (دولار)"
              hint={
                current?.ounce
                  ? `الحالي: $${fmtMoney(current.ounce.value)} · ${timeAgo(current.ounce.at)}`
                  : 'لم يُدخل سعر الأونصة بعد'
              }
            >
              <div className="flex gap-2">
                <NumberInput
                  value={ounce}
                  onChange={value => setOunceDraft(value === current?.ounce?.value ? undefined : value)}
                  suffix="USD/oz"
                  placeholder="2000"
                  className="h-11"
                  disabled={!isOwner}
                />
                <Button
                  variant={ounceChanged && isOwner ? 'primary' : 'secondary'}
                  className="h-11 shrink-0"
                  disabled={!ounceChanged || !isOwner || fetchOunce.isPending}
                  loading={saveOunce.isPending}
                  onClick={() => typeof ounce === 'number' && saveOunce.mutate(ounce)}
                >
                  حفظ
                </Button>
              </div>
            </Field>

            <Field
              label="سعر الصرف (العملة المحلية مقابل الدولار)"
              hint={
                current?.fx
                  ? `الحالي: ${fmtMoney(current.fx.value)} · ${current.fx.source === 'API' ? 'تلقائي' : 'يدوي'} · ${timeAgo(current.fx.at)}${current.fxMode === 'AUTO' ? ' — حفظ قيمة هنا يحوّله إلى يدوي' : ''}`
                  : 'لم يُدخل سعر الصرف بعد'
              }
            >
              <div className="flex gap-2">
                <NumberInput
                  value={fx}
                  onChange={value => setFxDraft(value === current?.fx?.value ? undefined : value)}
                  suffix={`${currency}/USD`}
                  placeholder="6.0"
                  className="h-11"
                />
                <Button
                  variant={fxChanged ? 'primary' : 'secondary'}
                  className="h-11 shrink-0"
                  disabled={!fxChanged}
                  loading={saveFx.isPending}
                  onClick={() => typeof fx === 'number' && saveFx.mutate(fx)}
                >
                  حفظ
                </Button>
              </div>
            </Field>

            {ounceDraft !== undefined || fxDraft !== undefined ? (
              <Button size="sm" variant="ghost" onClick={() => {
                setOunceDraft(undefined);
                setFxDraft(undefined);
              }}>
                استرجاع الأسعار المعتمدة
              </Button>
            ) : null}

            {!view?.ready ? (
              <div className="rounded-xl border border-[color-mix(in_oklab,var(--warning)_30%,transparent)] bg-warningsoft px-3 py-2.5 text-[12px] leading-5 text-text">
                أدخل السعرين معاً ليبدأ النظام بحساب أسعار الغرام والتقييم.
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="relative overflow-hidden">
          <div className="relative">
            <SectionTitle
              title="سعر الغرام لكل عيار"
              action={
                preview && (ounceChanged || fxChanged) ? (
                  <Badge tone="warning" dot>
                    معاينة غير محفوظة
                  </Badge>
                ) : null
              }
            />

            {isLoading ? (
              <div className="mt-4 space-y-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-14 rounded-xl" />
                ))}
              </div>
            ) : preview ? (
              <div className="mt-4 overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface2/60 text-[11px] text-muted">
                      <th className="px-3 py-2 text-start font-semibold">العيار</th>
                      <th className="px-3 py-2 text-end font-semibold">سعر الغرام</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((row) => (
                      <tr key={row.karat} className="border-b border-border/70 last:border-0">
                        <td className="px-3 py-3">
                          عيار {row.karat}
                        </td>
                        <td className="px-3 py-3 text-end">
                          <span className="text-[15px] font-semibold tabular-nums text-text">
                            {fmtMoney(row.pricePerGram)}
                          </span>
                          <span className="ms-1 text-[10px] text-muted">{currency}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {!preview.rows.some(row => row.karat === 24) && <tfoot>
                    <tr className="bg-surface2/50">
                      <td className="px-3 py-2.5 text-[12px] font-medium text-muted">
                        سعر غرام 24 (ذهب خالص)
                      </td>
                      <td className="px-3 py-2.5 text-end text-[13px] font-semibold tabular-nums text-gold">
                        {fmtMoney(preview.gramPrice24)}
                        <span className="ms-1 text-[10px] font-medium text-muted">{currency}</span>
                      </td>
                    </tr>
                  </tfoot>}
                </table>
              </div>
            ) : (
              <div className="mt-4 grid place-items-center rounded-xl border border-dashed border-border px-4 py-12 text-center">
                <Coins className="size-8 text-muted/60" />
                <p className="mt-3 text-sm font-medium text-text">الجدول غير متاح</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted">
                  أدخل سعر الأونصة وسعر الصرف لعرض أسعار الغرام لكل عيار.
                </p>
              </div>
            )}

          </div>
        </Card>
      </div>

      <FxRatesPanel refreshAll={invalidatePrices} />

      <PriceHistorySection currency={currency} />
    </div>
  );
}

function PriceHistorySection({ currency }: { currency: string }) {
  const [filter, setFilter] = useState<HistoryFilter>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data, isLoading } = useQuery({
    queryKey: ['prices', 'history', filter, page],
    queryFn: () =>
      api.get<Paged<PriceUpdate>>(
        `/prices/history${qs({ page, pageSize, type: filter === 'ALL' ? undefined : filter })}`,
      ),
  });

  const columns: Array<Column<PriceUpdate>> = [
    {
      key: 'type',
      header: 'النوع',
      cell: (row) => (
        <Badge tone={row.type === 'OUNCE' ? 'gold' : 'info'}>{row.type === 'OUNCE' ? 'أونصة' : 'صرف'}</Badge>
      ),
    },
    {
      key: 'value',
      header: 'القيمة',
      align: 'end',
      cell: (row) => (
        <span className="font-semibold tabular-nums text-text">
          {fmtMoney(row.value)}
          <span className="ms-1 text-[10px] font-medium text-muted">
            {row.type === 'OUNCE' ? 'USD' : currency}
          </span>
        </span>
      ),
    },
    {
      key: 'source',
      header: 'المصدر',
      cell: (row) => (
        <span className="text-xs text-muted">{row.source === 'MANUAL' ? 'يدوي' : 'تلقائي'}</span>
      ),
    },
    {
      key: 'user',
      header: 'أدخله',
      cell: (row) => <span className="text-xs text-text">{row.user?.name ?? '—'}</span>,
    },
    {
      key: 'at',
      header: 'التاريخ',
      align: 'end',
      cell: (row) => <span className="text-xs tabular-nums text-muted">{fmtDateTime(row.createdAt)}</span>,
    },
  ];

  return (
    <Card className="p-0">
      <div className="px-5 pt-4">
        <SectionTitle
          title="سجل تحديث الأسعار"
          action={<History className="size-4 text-muted" />}
        />
        <Tabs
          className="mt-3"
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
          items={[
            { value: 'ALL', label: 'الكل' },
            { value: 'OUNCE', label: 'الأونصة' },
            { value: 'FX', label: 'سعر الصرف' },
          ]}
        />
      </div>

      <div className="px-3 pb-3 pt-3 sm:px-5 sm:pb-5">
        <DataTable
          rows={data?.rows ?? []}
          columns={columns}
          rowKey={(row) => row.id}
          loading={isLoading}
          empty={
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <ArrowDown className="size-5 text-muted" />
              <p className="text-sm font-medium text-text">لا يوجد سجل بعد</p>
              <p className="text-xs text-muted">ستظهر هنا كل تحديثات الأسعار.</p>
            </div>
          }
          className="border-0 shadow-none"
          compact
        />
        {data ? (
          <Pagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} className="mt-3" />
        ) : null}
      </div>
    </Card>
  );
}
