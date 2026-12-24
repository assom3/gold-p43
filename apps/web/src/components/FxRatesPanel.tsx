import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Landmark, Pencil, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { cn } from '../lib/cn';
import { fmtDateTime, fmtMoney, timeAgo } from '../lib/format';
import type { FxOverview, FxRateView } from '../lib/types';
import { Badge, Button, Card, NumberInput, SectionTitle, Select, Skeleton } from './ui/primitives';
import { useToast } from './ui/toast';

export function FxRatesPanel({ refreshAll }: { refreshAll: () => Promise<void> }) {
  const toast = useToast();
  const { isOwner } = useAuth();
  const [banksOpen, setBanksOpen] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['fx'],
    queryFn: () => api.get<FxOverview>('/fx'),
    refetchInterval: 60_000,
  });

  const syncNow = useMutation({
    mutationFn: () => api.post<{ summary: { ok: string[]; failed: Array<{ kind: string }> } }>('/fx/sync', {}),
    onSuccess: async ({ summary }) => {
      if (summary.ok.includes('USD cash')) {
        toast.success(usd?.mode === 'MANUAL'
          ? 'جُلب سعر الدولار. اختر تلقائي لاعتماده بدل السعر اليدوي.'
          : 'تم تحديث سعر الدولار');
      } else if (summary.failed.some(error => error.kind === 'auth')) {
        toast.error('رُفض مفتاح الصرف. تحقّق من إعدادات الخادم.');
      } else toast.error('لم يُحدّث الدولار. راجع السعر قبل البيع.');
      await refreshAll();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذرت المزامنة'),
  });

  const setManual = useMutation({
    mutationFn: ({ key, value }: { key: string; value: number }) => api.put<unknown>(`/fx/${encodeURIComponent(key)}/manual`, { value }),
    onSuccess: async () => {
      toast.success('تم حفظ السعر يدوياً');
      await refreshAll();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذر الحفظ'),
  });

  const setAuto = useMutation({
    mutationFn: (key: string) => api.post<{ hasAuto: boolean }>(`/fx/${encodeURIComponent(key)}/auto`, {}),
    onSuccess: async ({ hasAuto }) => {
      toast.success(hasAuto ? 'عاد السعر للتلقائي' : 'التلقائي مفعّل — بانتظار أول تحديث');
      await refreshAll();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذر التبديل'),
  });

  const setBank = useMutation({
    mutationFn: (bank: string) => api.put<unknown>('/fx/cheque/bank', { bank }),
    onSuccess: async () => {
      toast.success('تم اعتماد المصرف لسعر الصك');
      await refreshAll();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'تعذر الاختيار'),
  });

  if (isError && !data) return <Card role="alert">تعذّر تحميل أسعار الصرف. أعد تحميل الصفحة.</Card>;
  if (isLoading || !data) {
    return (
      <Card>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-24 w-full" />
      </Card>
    );
  }

  const { rates, status } = data;
  const byKey = new Map(rates.map((r) => [r.key, r]));
  const usd = byKey.get('USD:CASH');
  const eur = byKey.get('EUR:CASH');
  const cheque = byKey.get('USD:CHEQUE');
  const banks = rates.filter((r) => r.category === 'BANK');
  const busy = setManual.isPending || setAuto.isPending || setBank.isPending || syncNow.isPending;

  function controls(rate: FxRateView) {
    return {
      rate,
      canEdit: isOwner,
      canFetch: status.configured || Boolean(rate.auto),
      busy,
      onManual: (value: number) => setManual.mutate({ key: rate.key, value }),
      onAuto: () => setAuto.mutate(rate.key),
    };
  }

  return (
    <Card className="space-y-4">
      <SectionTitle
        title="أسعار الصرف"
        action={
          isOwner && status.configured ? (
            <Button size="sm" variant="soft" icon={RefreshCw} loading={syncNow.isPending} onClick={() => syncNow.mutate()}>
              تحديث الآن
            </Button>
          ) : null
        }
      />

      {isOwner && !status.configured && (
        <p className="text-xs text-muted">جلب الصرف يحتاج مفتاح الخادم. يمكنك إدخال السعر يدوياً.</p>
      )}
      {status.configured && (status.stale || status.lastErrorKind) ? (
        <p role="alert" className="text-sm text-warning">
          {status.stale ? 'أسعار الصرف قديمة.' : 'تعذّر تحديث الصرف.'} تحقّق من السعر قبل البيع.
        </p>
      ) : null}

      <div className="grid gap-3 md:grid-cols-3">
        {usd && <RateCard {...controls(usd)} title="دولار / دينار" tag="كاش" />}
        {eur && <RateCard {...controls(eur)} title="يورو / دينار" tag="كاش" />}
        {cheque ? (
          <RateCard
            {...controls(cheque)}
            title="دولار / دينار"
            tag="صك مصدق"
            extra={
              banks.length > 0 && cheque.mode === 'AUTO' ? (
                <div className="mt-3">
                  <label className="mb-1 block text-[11px] font-medium text-muted">المصرف المعتمد لسعر الصك</label>
                  <Select
                    value={cheque.bank ?? ''}
                    placeholder="اختر مصرفاً"
                    disabled={!isOwner || busy}
                    onChange={(e) => e.target.value && setBank.mutate(e.target.value)}
                  >
                    {banks.map((b) => (
                      <option key={b.key} value={b.bank ?? ''}>
                        {b.bankNameAr ?? b.bankNameEn ?? b.bank}
                        {b.active ? ` — ${fmtMoney(b.active.value)}` : ''}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null
            }
          />
        ) : null}
      </div>

      <div className="rounded-xl border border-border">
        <button
          type="button"
          onClick={() => setBanksOpen((v) => !v)}
          className="flex min-h-11 w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start"
          aria-expanded={banksOpen}
        >
          <span className="flex items-center gap-2 text-[13px] font-semibold text-text">
            <Landmark className="size-4 text-muted" aria-hidden />
            أسعار المصارف (صك مصدق)
            <Badge tone="muted">{banks.length}</Badge>
          </span>
          <ChevronDown className={cn('size-4 text-muted transition-transform', banksOpen && 'rotate-180')} aria-hidden />
        </button>
        {banksOpen ? (
          <div className="divide-y divide-border border-t border-border">
            {banks.length === 0 ? (
              <p className="px-3.5 py-4 text-xs text-muted">
                لا توجد أسعار مصارف حاليًا. يمكنك إدخال سعر الصك يدويًا.
              </p>
            ) : (
              banks.map((b) => (
                <BankRow
                  key={b.key}
                  {...controls(b)}
                  selected={cheque?.mode === 'AUTO' && cheque.bank === b.bank}
                  onSelect={() => b.bank && setBank.mutate(b.bank)}
                />
              ))
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function SourceBadge({ rate }: { rate: FxRateView }) {
  if (!rate.active) return <Badge tone="muted">غير متوفر</Badge>;
  return rate.active.source === 'MANUAL' ? <Badge tone="warning" dot>يدوي</Badge> : <Badge tone="success" dot>تلقائي</Badge>;
}

function RateCard({
  rate,
  title,
  tag,
  canEdit,
  canFetch,
  busy,
  onManual,
  onAuto,
  extra,
}: {
  rate: FxRateView;
  title: string;
  tag: string;
  canEdit: boolean;
  canFetch: boolean;
  busy: boolean;
  onManual: (value: number) => void;
  onAuto: () => void;
  extra?: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | ''>('');

  const manualMode = rate.mode === 'MANUAL';
  const bankName = rate.category === 'CHEQUE' && !manualMode && rate.bank ? rate.bankNameAr : null;

  return (
    <div className="rounded-xl border border-border bg-surface2/40 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-text">{title}</p>
          <Badge tone={rate.category === 'CASH' ? 'gold' : 'info'} className="mt-1">
            {tag}
          </Badge>
        </div>
        <SourceBadge rate={rate} />
      </div>

      <p className="mt-3 text-2xl font-semibold tabular-nums tracking-tight text-text" dir="ltr">
        {rate.active ? fmtMoney(rate.active.value) : '—'}
      </p>
      <p className="mt-1 min-h-8 text-[11px] leading-4 text-muted">
        {rate.unavailable === 'PLAN' && !rate.active ? 'غير متاح حاليًا — يمكنك إدخاله يدوياً.' : null}
        {bankName ? <>المصرف: {bankName}. </> : null}
        {rate.active?.sourceAt && rate.active.source !== 'MANUAL' ? <>نُشر {timeAgo(rate.active.sourceAt)} · </> : null}
        {rate.active ? <span title={fmtDateTime(rate.active.at)}>{rate.active.source === 'MANUAL' ? 'أُدخل' : 'جُلب'} {timeAgo(rate.active.at)}</span> : null}
        {rate.category === 'CHEQUE' && !rate.active && rate.mode === 'AUTO' ? 'اختر المصرف المعتمد أو أدخل السعر يدوياً.' : null}
      </p>

      {manualMode && rate.auto ? (
        <p className="mt-1 text-[11px] text-muted">
          آخر سعر تلقائي: <span className="tabular-nums">{fmtMoney(rate.auto.value)}</span> (غير مفعّل)
        </p>
      ) : null}

      {canEdit ? (
        editing ? (
          <div className="mt-3 flex gap-2">
            <NumberInput value={draft} onChange={setDraft} placeholder="مثال: 10.50" className="h-11" aria-label={`${title} ${tag}`} />
            <Button
              variant="primary"
              size="md"
              disabled={typeof draft !== 'number' || draft <= 0 || busy}
              icon={Check}
              onClick={() => {
                if (typeof draft === 'number') {
                  onManual(draft);
                  setEditing(false);
                }
              }}
              aria-label="حفظ"
            />
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant={manualMode ? 'secondary' : 'primary'}
              disabled={busy || !manualMode || !canFetch}
              onClick={onAuto}
            >
              تلقائي
            </Button>
            <Button
              size="sm"
              variant={manualMode ? 'primary' : 'secondary'}
              icon={Pencil}
              disabled={busy}
              onClick={() => {
                setDraft(rate.active?.value ?? '');
                setEditing(true);
              }}
            >
              يدوي
            </Button>
          </div>
        )
      ) : null}
      {extra}
    </div>
  );
}

function BankRow({
  rate,
  selected,
  canEdit,
  canFetch,
  busy,
  onSelect,
  onManual,
  onAuto,
}: {
  rate: FxRateView;
  selected: boolean;
  canEdit: boolean;
  canFetch: boolean;
  busy: boolean;
  onSelect: () => void;
  onManual: (value: number) => void;
  onAuto: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | ''>('');
  const manual = rate.mode === 'MANUAL';

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-3">
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-[13px] font-medium text-text">{rate.bankNameAr ?? rate.bankNameEn ?? rate.bank}</p>
        <p className="text-[11px] text-muted">
          {rate.active?.sourceAt && rate.active.source !== 'MANUAL' ? `نُشر ${timeAgo(rate.active.sourceAt)}` : rate.active ? `أُدخل ${timeAgo(rate.active.at)}` : '—'}
        </p>
      </div>
      <SourceBadge rate={rate} />
      <span className="w-16 text-end text-sm font-semibold tabular-nums text-text" dir="ltr">
        {rate.active ? fmtMoney(rate.active.value) : '—'}
      </span>
      {canEdit ? (
        editing ? (
          <div className="flex w-full gap-2 sm:w-auto">
            <NumberInput value={draft} onChange={setDraft} className="h-10 sm:w-32" placeholder="8.25" />
            <Button
              variant="primary"
              icon={Check}
              disabled={typeof draft !== 'number' || draft <= 0 || busy}
              onClick={() => {
                if (typeof draft === 'number') {
                  onManual(draft);
                  setEditing(false);
                }
              }}
              aria-label="حفظ"
            />
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant={selected ? 'soft' : 'ghost'} disabled={busy || selected} onClick={onSelect}>
              {selected ? 'معتمد للصك' : 'اعتماد للصك'}
            </Button>
            {manual ? (
              <Button size="sm" variant="ghost" disabled={busy || !canFetch} onClick={onAuto}>
                تلقائي
              </Button>
            ) : null}
            <Button
              size="icon"
              variant="ghost"
              aria-label="تعديل يدوي"
              disabled={busy}
              onClick={() => {
                setDraft(rate.active?.value ?? '');
                setEditing(true);
              }}
            >
              <Pencil className="size-4" />
            </Button>
          </div>
        )
      ) : null}
    </div>
  );
}
