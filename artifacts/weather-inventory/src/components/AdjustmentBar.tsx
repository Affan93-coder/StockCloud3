import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface AdjustmentBarProps {
  value: number;
  maxAbsolute?: number;
  showLabel?: boolean;
  className?: string;
}

export function AdjustmentBar({
  value,
  maxAbsolute = 50,
  showLabel = true,
  className,
}: AdjustmentBarProps) {
  const pct = Math.min(Math.abs(value) / maxAbsolute, 1) * 100;
  const isPositive = value > 0;
  const isZero = value === 0;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {/* Bar visualization */}
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        {!isZero && (
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              isPositive ? 'bg-emerald-500' : 'bg-red-500'
            )}
            style={{ width: `${pct}%` }}
          />
        )}
        {isZero && (
          <div className="h-full w-full bg-muted-foreground/30 rounded-full" />
        )}
      </div>

      {/* Label */}
      {showLabel && (
        <div
          className={cn(
            'flex items-center gap-1 min-w-[58px] justify-end font-mono text-sm font-bold',
            isPositive ? 'text-emerald-500' : isZero ? 'text-muted-foreground' : 'text-red-500'
          )}
          data-testid="text-adjustment-value"
        >
          {isPositive ? (
            <TrendingUp className="w-3.5 h-3.5" />
          ) : isZero ? (
            <Minus className="w-3.5 h-3.5" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5" />
          )}
          {isPositive ? '+' : ''}{value}%
        </div>
      )}
    </div>
  );
}
