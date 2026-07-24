import { cn } from '@/lib/utils';
import type { RecommendationPriority } from '@workspace/api-client-react';

interface PriorityBadgeProps {
  priority: RecommendationPriority;
  className?: string;
}

const PRIORITY_CONFIG = {
  high: {
    label: 'HIGH',
    className: 'bg-destructive/15 text-destructive border-destructive/30',
    dot: 'bg-destructive',
  },
  medium: {
    label: 'MED',
    className: 'bg-amber-500/15 text-amber-400 border-amber-500/30 dark:text-amber-400',
    dot: 'bg-amber-400',
  },
  low: {
    label: 'LOW',
    className: 'bg-muted text-muted-foreground border-muted-border',
    dot: 'bg-muted-foreground',
  },
};

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.low;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-widest border',
        config.className,
        className
      )}
      data-testid={`badge-priority-${priority}`}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', config.dot)} />
      {config.label}
    </span>
  );
}
