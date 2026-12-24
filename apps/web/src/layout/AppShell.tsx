import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  DatabaseBackup,
  BarChart3,
  ClipboardCheck,
  Coins,
  Gem,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShoppingCart,
  Sun,
  TriangleAlert,
  UserRound,
  Users,
  Warehouse,
  X,
  KeyRound,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { GoldMark } from '../components/Brand';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { useSettings } from '../lib/queries';
import { api } from '../lib/api';
import { fmtMoney, timeAgo } from '../lib/format';
import type { CurrentPrices, PriceTableView } from '../lib/types';
import { Badge, Button, Field, Input, Spinner } from '../components/ui/primitives';
import { Modal } from '../components/ui/overlay';
import { useToast } from '../components/ui/toast';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  ownerOnly?: boolean;
}

const NAV: NavItem[] = [
  { to: '/', label: 'الرئيسية', icon: LayoutDashboard, end: true },
  { to: '/prices', label: 'أسعار الذهب', icon: Coins },
  { to: '/items', label: 'الأصناف', icon: Gem },
  { to: '/sales', label: 'المبيعات', icon: ShoppingCart },
  { to: '/inventory', label: 'المخزون والتقييم', icon: Warehouse },
  { to: '/stocktake', label: 'الجرد', icon: ClipboardCheck },
  { to: '/reports', label: 'التقارير', icon: BarChart3, ownerOnly: true },
  { to: '/settings', label: 'الإعدادات', icon: Settings, ownerOnly: true },
  { to: '/users', label: 'المستخدمون', icon: Users, ownerOnly: true },
  { to: '/backups', label: 'النسخ الاحتياطي', icon: DatabaseBackup, ownerOnly: true },
];

export function AppShell() {
  const { logout, isOwner } = useAuth();
  const { theme, toggle } = useTheme();
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);

  const settings = useSettings();

  const { data: priceView } = useQuery({
    queryKey: ['prices', 'table'],
    queryFn: () => api.get<PriceTableView>('/prices/table'),
    refetchInterval: 60_000,
  });

  const items = NAV.filter((item) => !item.ownerOnly || isOwner);

  return (
    <div className="min-h-dvh">
      {drawer ? (
        <button
          type="button"
          aria-label="إغلاق القائمة"
          onClick={() => setDrawer(false)}
          className="fixed inset-0 z-40 bg-[#0b0c10]/50 backdrop-blur-[2px] lg:hidden"
        />
      ) : null}

      <aside
        className={cn(
          'bg-surface no-print fixed inset-y-0 start-0 z-50 flex w-[230px] flex-col border-e border-border',
          'lg:translate-x-0',
          drawer ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-border px-4">
          <GoldMark className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold leading-tight text-text">{settings?.shopName ?? 'محل الذهب'}</p>
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setDrawer(false)} aria-label="إغلاق">
            <X className="size-4" />
          </Button>
        </div>

        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto scroll-thin p-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-goldsoft text-text'
                    : 'text-muted hover:bg-surface2 hover:text-text',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <span className="absolute inset-y-2 -start-3 w-1 rounded-e-full bg-gold" aria-hidden />
                  ) : null}
                  <item.icon className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

      </aside>

      <BottomNav onMore={() => setDrawer(true)} />

      <div className="lg:ps-[230px]">
        <header className="no-print sticky top-0 z-30 border-b border-border bg-surface">
          <div className="flex h-14 items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-5">
            <p className="min-w-0 flex-1 truncate text-[15px] font-bold text-text md:hidden">{settings?.shopName ?? 'محل الذهب'}</p>
            <PricePills view={priceView} className="hidden md:flex" />
            {priceView?.current.ounce && (
              <span className="hidden text-xs text-muted xl:inline">تحديث الأونصة {timeAgo(priceView.current.ounce.at)}</span>
            )}

            <div className="flex items-center gap-1 md:ms-auto md:gap-1.5">
              {priceView?.current.stale ? (
                <Badge tone="warning" dot className="inline-flex">
                  السعر متقادم
                </Badge>
              ) : null}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggle}
                aria-label={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
                title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
              >
                {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
              <UserMenu onLogout={async () => { await logout(); navigate('/login', { replace: true }); }} />
            </div>
          </div>
          <PricePills view={priceView} compact className="border-t border-border/60 px-3 py-1.5 md:hidden" />
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-3 pb-28 pt-4 sm:px-5 sm:py-6 lg:px-7 lg:pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function PricePills({
  view,
  compact = false,
  className,
}: {
  view: PriceTableView | undefined;
  compact?: boolean;
  className?: string;
}) {
  const current: CurrentPrices | undefined = view?.current;
  const row21 = view?.table?.rows.find((r) => r.karat === 21);

  const pills: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: 'أونصة', value: current?.ounce ? `$${fmtMoney(current.ounce.value)}` : '—' },
    { label: 'صرف', value: current?.fx ? fmtMoney(current.fx.value) : '—' },
    { label: 'غرام 21', value: row21 ? fmtMoney(row21.pricePerGram) : '—', accent: true },
  ];

  return (
    <div className={cn(compact ? 'grid grid-cols-3 gap-1' : 'flex min-w-0 items-center gap-1.5 overflow-x-auto scroll-thin', className)}>
      {pills.map((pill) => (
        <div
          key={pill.label}
          className={cn(
            'flex items-baseline gap-1 whitespace-nowrap rounded-lg border px-2 py-1 sm:gap-1.5 sm:px-2.5',
            compact ? 'min-w-0 flex-col items-center justify-center gap-0 px-1' : 'shrink-0',
            pill.accent ? 'border-[color-mix(in_oklab,var(--gold)_30%,transparent)] bg-goldsoft/70' : 'border-border bg-surface',
          )}
          title={pill.value}
        >
          <span className="text-xs font-medium text-muted">{pill.label}</span>
          <span className={cn('text-sm font-semibold tabular-nums', pill.accent ? 'text-gold' : 'text-text')}>
            {pill.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function UserMenu({ onLogout }: { onLogout: () => Promise<void> }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  if (!user) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-surface2"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="grid size-8 place-items-center rounded-lg bg-goldsoft text-xs font-bold text-gold">
          {user.name.trim().charAt(0) || 'م'}
        </span>
        <span className="hidden text-start sm:block">
          <span className="block max-w-[120px] truncate text-xs font-semibold leading-4 text-text">{user.name}</span>
          <span className="block text-[10px] leading-3 text-muted">{user.role === 'OWNER' ? 'مالك' : 'بائع'}</span>
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          className="animate-in absolute end-0 top-[calc(100%+8px)] z-50 w-56 overflow-hidden rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-m)]"
        >
          <div className="border-b border-border px-2.5 pb-2 pt-1">
            <p className="truncate text-[13px] font-semibold text-text">{user.name}</p>
            <p className="truncate text-[11px] text-muted">@{user.username}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setPwdOpen(true);
            }}
            className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-text transition-colors hover:bg-surface2"
          >
            <KeyRound className="size-4 text-muted" />
            تغيير كلمة المرور
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => void onLogout()}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-danger transition-colors hover:bg-dangersoft"
          >
            <LogOut className="size-4" />
            تسجيل الخروج
          </button>
        </div>
      ) : null}

      <ChangePasswordModal open={pwdOpen} onClose={() => setPwdOpen(false)} />
    </div>
  );
}

function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setError(null);
    }
  }, [open]);

  async function submit() {
    setError(null);
    if (next.length < 8) {
      setError('كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل');
      return;
    }
    if (next !== confirm) {
      setError('كلمتا المرور غير متطابقتين');
      return;
    }
    setSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      toast.success('تم تغيير كلمة المرور بنجاح');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تغيير كلمة المرور');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="تغيير كلمة المرور"
      description="اختر كلمة مرور قوية لا تقل عن 8 أحرف."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            إلغاء
          </Button>
          <Button variant="primary" onClick={() => void submit()} loading={saving}>
            حفظ
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="كلمة المرور الحالية" required>
          <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
        </Field>
        <Field label="كلمة المرور الجديدة" required>
          <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
        </Field>
        <Field label="تأكيد كلمة المرور" required error={error ?? undefined}>
          <Input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit();
            }}
          />
        </Field>
        {saving ? (
          <div className="flex items-center gap-2 text-xs text-muted">
            <Spinner className="size-4" /> جارٍ الحفظ…
          </div>
        ) : null}
        <p className="flex items-center gap-1.5 text-[11px] text-muted">
          <UserRound className="size-3.5" /> سيتم إنهاء الجلسات الأخرى تلقائياً بعد التغيير.
        </p>
        <p className="flex items-center gap-1.5 text-[11px] text-muted">
          <TriangleAlert className="size-3.5" />
          لا تشارك كلمة المرور مع أي شخص.
        </p>
      </div>
    </Modal>
  );
}

const BOTTOM_NAV: Array<{ to: string; label: string; icon: LucideIcon; end?: boolean }> = [
  { to: '/', label: 'الرئيسية', icon: LayoutDashboard, end: true },
  { to: '/items', label: 'الأصناف', icon: Gem },
  { to: '/sales/new', label: 'بيع جديد', icon: ShoppingCart },
  { to: '/prices', label: 'الأسعار', icon: Coins },
];

function BottomNav({ onMore }: { onMore: () => void }) {
  const itemClass = (active: boolean) =>
    cn(
      'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors',
      active ? 'text-gold' : 'text-muted',
    );

  return (
    <nav
      aria-label="التنقل السريع"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex h-16 max-w-xl items-stretch gap-1 px-2 py-1">
        {BOTTOM_NAV.map((item) => {
          const primary = item.to === '/sales/new';
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => itemClass(isActive)}>
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'grid h-7 w-12 place-items-center rounded-full transition-colors',
                      primary
                        ? 'bg-gold text-surface'
                        : isActive
                          ? 'bg-goldsoft'
                          : '',
                    )}
                  >
                    <item.icon className="size-5" aria-hidden />
                  </span>
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
        <button type="button" onClick={onMore} className={itemClass(false)} aria-label="المزيد">
          <span className="grid h-7 w-12 place-items-center rounded-full">
            <Menu className="size-5" aria-hidden />
          </span>
          <span>المزيد</span>
        </button>
      </div>
    </nav>
  );
}
