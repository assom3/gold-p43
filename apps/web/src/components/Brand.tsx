import { cn } from '../lib/cn';

export function GoldMark({ className }: { className?: string }) {
  return <img src="/favicon.svg" className={cn('size-10', className)} alt="" />;
}

export function Splash({ label = 'جارٍ التحميل…' }: { label?: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <div className="flex flex-col items-center gap-4">
        <GoldMark className="size-14 animate-pulse" />
        <p className="text-sm font-medium text-muted">{label}</p>
      </div>
    </div>
  );
}
