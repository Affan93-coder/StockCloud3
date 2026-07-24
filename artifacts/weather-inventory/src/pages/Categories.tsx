import { useState } from 'react';
import { ChevronDown, ChevronRight, Grid3X3, Package, AlertTriangle, Layers } from 'lucide-react';
import {
  useGetCategories,
  getGetCategoriesQueryKey,
  useGetRecommendations,
  getGetRecommendationsQueryKey,
} from '@workspace/api-client-react';
import type { CategoryItem, Recommendation } from '@workspace/api-client-react';
import { useCity } from '@/hooks/use-city';
import { CitySearch } from '@/components/CitySearch';
import { PriorityBadge } from '@/components/PriorityBadge';
import { AdjustmentBar } from '@/components/AdjustmentBar';
import { SkeletonCard } from '@/components/SkeletonCard';
import { cn } from '@/lib/utils';

const WEATHER_SENSITIVITY: Record<string, { label: string; color: string }> = {
  'Beverages': { label: 'High Sensitivity', color: 'text-destructive border-destructive/30 bg-destructive/10' },
  'Clothing': { label: 'Very High Sensitivity', color: 'text-destructive border-destructive/30 bg-destructive/10' },
  'Food': { label: 'Moderate Sensitivity', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  'Sports': { label: 'High Sensitivity', color: 'text-destructive border-destructive/30 bg-destructive/10' },
  'Home': { label: 'Low Sensitivity', color: 'text-muted-foreground border-border bg-muted' },
  'Personal Care': { label: 'Moderate Sensitivity', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
};

function getSensitivity(category: string) {
  for (const [key, val] of Object.entries(WEATHER_SENSITIVITY)) {
    if (category.toLowerCase().includes(key.toLowerCase())) return val;
  }
  return { label: 'Moderate Sensitivity', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' };
}

export function Categories() {
  const { city, updateCity } = useCity();
  const [searchCity, setSearchCity] = useState(city);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const {
    data: categoriesData,
    isLoading: catsLoading,
    isError: catsError,
  } = useGetCategories({
    query: { queryKey: getGetCategoriesQueryKey() },
  });

  const {
    data: recsData,
    isLoading: recsLoading,
  } = useGetRecommendations(
    { city: searchCity },
    { query: { enabled: !!searchCity, queryKey: getGetRecommendationsQueryKey({ city: searchCity }) } }
  );

  const handleSearch = (newCity: string) => {
    updateCity(newCity);
    setSearchCity(newCity);
  };

  const toggleCategory = (name: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const categories = categoriesData?.categories ?? [];
  const recommendations = recsData?.recommendations ?? [];

  // Build a map from product name → recommendation
  const recByProduct = new Map(recommendations.map((r) => [r.product, r]));
  // Build a map from category name → recommendations
  const recsByCategory = new Map<string, typeof recommendations>();
  for (const rec of recommendations) {
    const arr = recsByCategory.get(rec.category) || [];
    arr.push(rec);
    recsByCategory.set(rec.category, arr);
  }

  const isLoading = catsLoading || recsLoading;

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-lg font-bold text-foreground tracking-tight">Category Breakdown</h1>
        <p className="text-xs text-muted-foreground font-mono mt-0.5">
          {categories.length} categories — weather sensitivity analysis
        </p>
      </div>

      {/* Search */}
      <CitySearch
        city={searchCity}
        onSearch={handleSearch}
        isLoading={isLoading}
        className="mb-6"
      />

      {/* Categories */}
      {catsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} lines={4} />
          ))}
        </div>
      ) : catsError ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <AlertTriangle className="w-8 h-8 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load categories.</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="py-12 text-center">
          <Layers className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No categories found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat, i) => (
            <CategoryCard
              key={cat.name}
              cat={cat}
              catRecs={recsByCategory.get(cat.name) || []}
              recByProduct={recByProduct}
              isExpanded={expandedCategories.has(cat.name)}
              onToggle={() => toggleCategory(cat.name)}
              index={i}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface CategoryCardProps {
  cat: CategoryItem;
  catRecs: Recommendation[];
  recByProduct: Map<string, Recommendation>;
  isExpanded: boolean;
  onToggle: () => void;
  index: number;
}

function CategoryCard({ cat, catRecs, recByProduct, isExpanded, onToggle, index }: CategoryCardProps) {
  const sensitivity = getSensitivity(cat.name);
  const highCount = catRecs.filter((r) => r.priority === 'high').length;
  const avgAdj =
    catRecs.length > 0
      ? Math.round(catRecs.reduce((s, r) => s + r.adjustment_pct, 0) / catRecs.length)
      : 0;

  return (
    <div
      className="rounded-lg border border-card-border bg-card overflow-hidden animate-fade-in-up"
      style={{ animationDelay: `${index * 0.05}s` }}
      data-testid={`card-category-${cat.name.replace(/\s+/g, '-').toLowerCase()}`}
    >
      {/* Header row */}
      <button
        data-testid={`button-toggle-category-${cat.name.replace(/\s+/g, '-').toLowerCase()}`}
        className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/20 transition-colors text-left"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Grid3X3 className="w-4 h-4 text-primary shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-foreground">{cat.name}</span>
              <span
                className={cn(
                  'text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded border',
                  sensitivity.color
                )}
                data-testid={`badge-sensitivity-${cat.name.replace(/\s+/g, '-').toLowerCase()}`}
              >
                {sensitivity.label}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-muted-foreground">{cat.products.length} products</span>
              {catRecs.length > 0 && (
                <>
                  <span className="text-muted-foreground text-xs">·</span>
                  <span className={cn('text-xs font-mono', avgAdj > 0 ? 'text-emerald-500' : avgAdj < 0 ? 'text-red-500' : 'text-muted-foreground')}>
                    {avgAdj > 0 ? '+' : ''}{avgAdj}% avg
                  </span>
                  {highCount > 0 && (
                    <>
                      <span className="text-muted-foreground text-xs">·</span>
                      <span className="text-xs text-destructive font-medium">{highCount} high priority</span>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        <div className="shrink-0 ml-3 text-muted-foreground">
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>

      {/* Expanded product list */}
      {isExpanded && (
        <div className="border-t border-border">
          {cat.products.map((productName, pi) => {
            const rec = recByProduct.get(productName);
            return (
              <div
                key={productName}
                data-testid={`row-product-${pi}`}
                className={cn(
                  'flex items-center gap-3 px-4 py-2.5 border-b border-border/50 last:border-0',
                  'hover:bg-muted/20 transition-colors animate-slide-in-left'
                )}
                style={{ animationDelay: `${pi * 0.03}s` }}
              >
                <Package className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="flex-1 text-sm text-foreground min-w-0 truncate">{productName}</span>
                {rec ? (
                  <>
                    <div className="hidden sm:block shrink-0 text-xs text-muted-foreground font-mono">
                      {rec.base_stock} → {rec.recommended_stock}
                    </div>
                    <div className="w-32 shrink-0">
                      <AdjustmentBar value={rec.adjustment_pct} />
                    </div>
                    <PriorityBadge priority={rec.priority} />
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground font-mono">No rec. data</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
