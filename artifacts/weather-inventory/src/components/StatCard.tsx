import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
  className?: string;
  testId?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, sub, accent, className, testId, icon }: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-card-border bg-card px-4 py-4 flex flex-col gap-1',
        accent && 'border-primary/30 bg-primary/5',
        className
      )}
      data-testid={testId || 'stat-card'}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground">{label}</span>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <div className={cn('text-2xl font-bold leading-none', accent ? 'text-primary' : 'text-foreground')}>
        {value}
      </div>
      {sub && (
        <div className="text-xs text-muted-foreground">{sub}</div>
      )}
    </div>
  );
}
