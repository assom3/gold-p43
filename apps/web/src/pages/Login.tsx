import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, UserRound } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { GoldMark } from '../components/Brand';
import { Button, Field, Input } from '../components/ui/primitives';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول');
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <section className="card w-full max-w-[410px] p-6 sm:p-9">
        <div className="flex items-center gap-3 border-b pb-5">
          <GoldMark className="size-11" />
          <h1 className="text-lg font-bold">تسعير ومخزون الذهب</h1>
        </div>
        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <Field label="اسم المستخدم" required htmlFor="username">
            <div className="relative">
              <UserRound className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="ps-9"
                placeholder="admin"
                autoComplete="username"
                autoFocus
                required
              />
            </div>
          </Field>

          <Field label="كلمة المرور" required htmlFor="password">
            <div className="relative">
              <Lock className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                id="password"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="ps-9 pe-10"
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted transition-colors hover:text-text"
                aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          {error ? (
            <div className="rounded-xl border border-[color-mix(in_oklab,var(--danger)_30%,transparent)] bg-dangersoft px-3 py-2.5 text-[13px] font-medium text-danger">
              {error}
            </div>
          ) : null}

          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            {loading ? 'جارٍ الدخول…' : 'تسجيل الدخول'}
          </Button>
        </form>
      </section>
    </main>
  );
}
