import { useState, useMemo, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, AlertTriangle, Package } from 'lucide-react';
import {
  useGetRecommendations,
  getGetRecommendationsQueryKey,
} from '@workspace/api-client-react';
import type { Recommendation, RecommendationPriority } from '@workspace/api-client-react';
import { useCity } from '@/hooks/use-city';
import { CitySearch } from '@/components/CitySearch';
import { PriorityBadge } from '@/components/PriorityBadge';
import { AdjustmentBar } from '@/components/AdjustmentBar';
import { SkeletonRow } from '@/components/SkeletonCard';
import { cn } from '@/lib/utils';

type SortKey = 'adjustment_pct' | 'product' | 'category' | 'base_stock' | 'recommended_stock';
type SortDir = 'asc' | 'desc';

const CATEGORIES = ['All Categories'] as const;
const PRIORITIES = ['All Priorities', 'high', 'medium', 'low'] as const;

export function Recommendations() {
  const { city, updateCity } = useCity();
  const [searchCity, setSearchCity] = useState(city);
  const [sortKey, setSortKey] = useState<SortKey>('adjustment_pct');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filterCategory, setFilterCategory] = useState('All Categories');
  const [filterPriority, setFilterPriority] = useState('All Priorities');

  const {
    data: recsData,
    isLoading,
    isError,
    error: recsErr,
    refetch,
  } = useGetRecommendations(
    { city: searchCity },
    { query: { enabled: !!searchCity, queryKey: getGetRecommendationsQueryKey({ city: searchCity }) } }
  );

  useEffect(() => {
    if (recsErr) {
      console.error('[RecommendationsFetch] Failed to load recommendations:', recsErr);
    }
  }, [recsErr]);

  const handleSearch = (newCity: string) => {
    updateCity(newCity);
    setSearchCity(newCity);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const recommendations = recsData?.recommendations ?? [];

  const allCategories = useMemo(() => {
    const cats = Array.from(new Set(recommendations.map((r) => r.category)));
    return ['All Categories', ...cats.sort()];
  }, [recommendations]);

  const filtered = useMemo(() => {
    return recommendations.filter((r) => {
      if (filterCategory !== 'All Categories' && r.category !== filterCategory) return false;
      if (filterPriority !== 'All Priorities' && r.priority !== filterPriority) return false;
      return true;
    });
  }, [recommendations, filterCategory, filterPriority]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let aVal: string | number = a[sortKey];
      let bVal: string | number = b[sortKey];
      if (sortKey === 'adjustment_pct') {
        aVal = Math.abs(a.adjustment_pct);
        bVal = Math.abs(b.adjustment_pct);
      }
      const dir = sortDir === 'asc' ? 1 : -1;
      if (typeof aVal === 'string') return aVal.localeCompare(bVal as string) * dir;
      return ((aVal as number) - (bVal as number)) * dir;
    });
  }, [filtered, sortKey, sortDir]);

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-lg font-bold text-foreground tracking-tight">Stock Recommendations</h1>
        <p className="text-xs text-muted-foreground font-mono mt-0.5">
          All {recommendations.length} products — weather-adjusted stock levels
        </p>
      </div>

      {/* Search */}
      <CitySearch
        city={searchCity}
        onSearch={handleSearch}
        isLoading={isLoading}
        className="mb-5"
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          data-testid="select-filter-category"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
        >
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          data-testid="select-filter-priority"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p === 'All Priorities' ? 'All Priorities' : p.charAt(0).toUpperCase() + p.slice(1)}</option>
          ))}
        </select>
        {(filterCategory !== 'All Categories' || filterPriority !== 'All Priorities') && (
          <button
            data-testid="button-clear-filters"
            onClick={() => { setFilterCategory('All Categories'); setFilterPriority('All Priorities'); }}
            className="px-3 py-2 text-xs font-medium text-primary hover:opacity-80 transition-opacity"
          >
            Clear filters
          </button>
        )}
        <span className="ml-auto text-xs text-muted-foreground font-mono">
          {sorted.length} of {recommendations.length}
        </span>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-card-border bg-card overflow-hidden">
        {/* Table header */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <Th label="SKU" small className="w-16" />
                <Th
                  label="Product"
                  sortKey="product"
                  currentSort={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
                <Th
                  label="Category"
                  sortKey="category"
                  currentSort={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="hidden md:table-cell"
                />
                <Th
                  label="Base Stock"
                  sortKey="base_stock"
                  currentSort={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="hidden sm:table-cell text-right"
                />
                <Th
                  label="Rec. Stock"
                  sortKey="recommended_stock"
                  currentSort={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="hidden sm:table-cell text-right"
                />
                <Th
                  label="Adjustment"
                  sortKey="adjustment_pct"
                  currentSort={sortKey}
                  sortDir={sortDir}
                  onSort={handleSort}
                  className="w-44"
                />
                <Th label="Priority" className="w-24" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="p-0">
                      <SkeletonRow />
                    </td>
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <AlertTriangle className="w-6 h-6 text-destructive" />
                      <p className="text-sm text-muted-foreground">Failed to load recommendations.</p>
                      <button
                        data-testid="button-retry-recommendations"
                        onClick={() => refetch()}
                        className="text-xs text-primary hover:opacity-80 font-medium"
                      >
                        Try again
                      </button>
                    </div>
                  </td>
                </tr>
              ) : sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center">
                    <Package className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No products match your filters</p>
                  </td>
                </tr>
              ) : (
                sorted.map((rec, i) => (
                  <RecommendationRow key={rec.sku} rec={rec} index={i} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {recsData?.generated_at && (
        <div className="mt-3 text-[11px] font-mono text-muted-foreground text-right">
          Generated {new Date(recsData.generated_at).toLocaleString('en-GB')} for {recsData.city}
        </div>
      )}
    </div>
  );
}

function RecommendationRow({ rec, index }: { rec: Recommendation; index: number }) {
  return (
    <tr
      data-testid={`row-rec-${rec.sku}`}
      className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors duration-100 animate-fade-in-up"
      style={{ animationDelay: `${Math.min(index * 0.03, 0.3)}s` }}
    >
      <td className="px-4 py-3">
        <span className="text-[11px] font-mono text-muted-foreground">{rec.sku}</span>
      </td>
      <td className="px-4 py-3">
        <span className="text-sm font-medium text-foreground">{rec.product}</span>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <span className="text-xs text-muted-foreground">{rec.category}</span>
      </td>
      <td className="px-4 py-3 hidden sm:table-cell text-right">
        <span className="text-xs font-mono text-muted-foreground">{rec.base_stock}</span>
      </td>
      <td className="px-4 py-3 hidden sm:table-cell text-right">
        <span className="text-xs font-mono font-semibold text-foreground">{rec.recommended_stock}</span>
      </td>
      <td className="px-4 py-3">
        <AdjustmentBar value={rec.adjustment_pct} />
      </td>
      <td className="px-4 py-3">
        <PriorityBadge priority={rec.priority} />
      </td>
    </tr>
  );
}

interface ThProps {
  label: string;
  sortKey?: SortKey;
  currentSort?: SortKey;
  sortDir?: SortDir;
  onSort?: (key: SortKey) => void;
  className?: string;
  small?: boolean;
}

function Th({ label, sortKey, currentSort, sortDir, onSort, className, small }: ThProps) {
  const isActive = sortKey && currentSort === sortKey;

  if (!sortKey || !onSort) {
    return (
      <th className={cn('px-4 py-2.5 text-left', className)}>
        <span className={cn('text-[11px] font-mono uppercase tracking-widest text-muted-foreground', small && 'text-[10px]')}>
          {label}
        </span>
      </th>
    );
  }

  return (
    <th className={cn('px-4 py-2.5 text-left', className)}>
      <button
        data-testid={`button-sort-${sortKey}`}
        onClick={() => onSort(sortKey)}
        className="flex items-center gap-1 text-[11px] font-mono uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors group"
      >
        {label}
        <span className={cn('transition-colors', isActive ? 'text-primary' : 'text-muted-foreground/40 group-hover:text-muted-foreground')}>
          {isActive ? (
            sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
          ) : (
            <ArrowUpDown className="w-3 h-3" />
          )}
        </span>
      </button>
    </th>
  );
}
