import { cn } from '@/lib/utils';

interface SkeletonCardProps {
  className?: string;
  lines?: number;
}

export function SkeletonCard({ className, lines = 3 }: SkeletonCardProps) {
  return (
    <div
      className={cn('rounded-lg border border-card-border bg-card p-4 animate-pulse', className)}
      data-testid="skeleton-card"
    >
      <div className="h-3 bg-muted rounded w-24 mb-3" />
      <div className="h-8 bg-muted rounded w-32 mb-4" />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-2.5 bg-muted rounded mb-2"
          style={{ width: `${70 + Math.sin(i) * 20}%` }}
        />
      ))}
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div
      className="flex items-center gap-4 p-4 border-b border-border animate-pulse"
      data-testid="skeleton-row"
    >
      <div className="h-3 bg-muted rounded w-16" />
      <div className="h-3 bg-muted rounded flex-1" />
      <div className="h-3 bg-muted rounded w-20" />
      <div className="h-3 bg-muted rounded w-20" />
      <div className="h-3 bg-muted rounded w-24 flex-1" />
      <div className="h-5 bg-muted rounded w-14" />
    </div>
  );
}

export function SkeletonWeather() {
  return (
    <div
      className="rounded-lg border border-card-border bg-card p-5 animate-pulse"
      data-testid="skeleton-weather"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="h-2.5 bg-muted rounded w-28 mb-3" />
          <div className="h-14 bg-muted rounded w-36 mb-4" />
          <div className="flex gap-4">
            <div className="h-3 bg-muted rounded w-24" />
            <div className="h-3 bg-muted rounded w-20" />
            <div className="h-3 bg-muted rounded w-22" />
          </div>
        </div>
        <div className="w-16 h-16 bg-muted rounded" />
      </div>
    </div>
  );
}
