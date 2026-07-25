import { useState, useEffect } from 'react';
import { Link } from 'wouter';
import {
  AlertTriangle,
  ArrowRight,
  Package,
  TrendingUp,
  RefreshCw,
  Activity,
} from 'lucide-react';
import {
  useGetWeather,
  getGetWeatherQueryKey,
  useGetRecommendations,
  getGetRecommendationsQueryKey,
} from '@workspace/api-client-react';
import { useCity } from '@/hooks/use-city';
import { CitySearch } from '@/components/CitySearch';
import { WeatherPanel } from '@/components/WeatherPanel';
import { PriorityBadge } from '@/components/PriorityBadge';
import { AdjustmentBar } from '@/components/AdjustmentBar';
import { StatCard } from '@/components/StatCard';
import { SkeletonWeather, SkeletonCard, SkeletonRow } from '@/components/SkeletonCard';
import { cn } from '@/lib/utils';

/** Extract a human-readable message from an unknown error value. */
function extractMessage(err: unknown): string {
  if (!err) return 'Unknown error';
  if (typeof err === 'string') return err;
  if (typeof err === 'object') {
    // Orval ApiError shape: { status, data: { error } }
    const e = err as Record<string, unknown>;
    if (e['data'] && typeof e['data'] === 'object') {
      const data = e['data'] as Record<string, unknown>;
      if (typeof data['error'] === 'string') return data['error'];
    }
    if (typeof e['message'] === 'string') return e['message'];
    if (typeof e['statusText'] === 'string') return e['statusText'];
  }
  return String(err);
}

export function Dashboard() {
  const { city, updateCity } = useCity();
  const [searchCity, setSearchCity] = useState(city);

  const {
    data: weather,
    isLoading: weatherLoading,
    isError: weatherError,
    error: weatherErr,
    refetch: refetchWeather,
  } = useGetWeather(
    { city: searchCity },
    { query: { enabled: !!searchCity, queryKey: getGetWeatherQueryKey({ city: searchCity }) } }
  );

  const {
    data: recsData,
    isLoading: recsLoading,
    isError: recsError,
    error: recsErr,
    refetch: refetchRecs,
  } = useGetRecommendations(
    { city: searchCity },
    { query: { enabled: !!searchCity, queryKey: getGetRecommendationsQueryKey({ city: searchCity }) } }
  );

  // Log detailed errors to the console for debugging without exposing them in the UI
  useEffect(() => {
    if (weatherErr) {
      console.error('[WeatherFetch] Failed to load weather data:', weatherErr);
    }
  }, [weatherErr]);

  useEffect(() => {
    if (recsErr) {
      console.error('[RecommendationsFetch] Failed to load recommendations:', recsErr);
    }
  }, [recsErr]);

  const handleSearch = (newCity: string) => {
    updateCity(newCity);
    setSearchCity(newCity);
  };

  const handleRefresh = () => {
    refetchWeather();
    refetchRecs();
  };

  const isLoading = weatherLoading || recsLoading;
  const recommendations = recsData?.recommendations ?? [];
  const topFive = [...recommendations]
    .sort((a, b) => Math.abs(b.adjustment_pct) - Math.abs(a.adjustment_pct))
    .slice(0, 5);

  const highPriorityCount = recommendations.filter((r) => r.priority === 'high').length;
  const totalAffected = recommendations.filter((r) => r.adjustment_pct !== 0).length;
  const avgAdjustment =
    recommendations.length > 0
      ? Math.round(recommendations.reduce((sum, r) => sum + Math.abs(r.adjustment_pct), 0) / recommendations.length)
      : 0;

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-lg font-bold text-foreground tracking-tight">Command Dashboard</h1>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">
            Real-time weather-driven stock intelligence
          </p>
        </div>
        <button
          data-testid="button-refresh"
          onClick={handleRefresh}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded border border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', isLoading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Search */}
      <CitySearch
        city={searchCity}
        onSearch={handleSearch}
        isLoading={isLoading}
        className="mb-6"
      />

      {/* Weather Panel */}
      <div className="mb-6 animate-fade-in-up">
        {weatherLoading ? (
          <SkeletonWeather />
        ) : weatherError ? (
          <ErrorState
            message="Unable to fetch weather data for this city."
            detail={extractMessage(weatherErr)}
            onRetry={() => refetchWeather()}
          />
        ) : weather ? (
          <WeatherPanel weather={weather} />
        ) : null}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {recsLoading ? (
          <>
            {[0, 1, 2, 3].map((i) => (
              <SkeletonCard key={i} lines={1} className="h-20" />
            ))}
          </>
        ) : (
          <>
            <StatCard
              label="Products Affected"
              value={totalAffected}
              sub="require stock adjustment"
              testId="stat-products-affected"
              icon={<Package className="w-4 h-4" />}
            />
            <StatCard
              label="High Priority"
              value={highPriorityCount}
              sub="urgent actions needed"
              accent={highPriorityCount > 0}
              testId="stat-high-priority"
              icon={<AlertTriangle className="w-4 h-4" />}
            />
            <StatCard
              label="Avg Adjustment"
              value={`${avgAdjustment}%`}
              sub="mean deviation from base"
              testId="stat-avg-adjustment"
              icon={<TrendingUp className="w-4 h-4" />}
            />
            <StatCard
              label="Total Products"
              value={recommendations.length}
              sub="tracked across categories"
              testId="stat-total-products"
              icon={<Activity className="w-4 h-4" />}
            />
          </>
        )}
      </div>

      {/* Top 5 Recommendations */}
      <div className="rounded-lg border border-card-border bg-card overflow-hidden animate-fade-in-up stagger-2">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Priority Recommendations</h2>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">Top 5 by adjustment magnitude</p>
          </div>
          <Link
            href="/recommendations"
            data-testid="link-view-all-recommendations"
            className="flex items-center gap-1.5 text-xs font-medium text-primary hover:opacity-80 transition-opacity"
          >
            View all
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recsLoading ? (
          <div>
            {[0, 1, 2, 3, 4].map((i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : recsError ? (
          <div className="p-6">
            <ErrorState
              message="Unable to load recommendations."
              detail={extractMessage(recsErr)}
              onRetry={() => refetchRecs()}
            />
          </div>
        ) : topFive.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No recommendations available</p>
          </div>
        ) : (
          <div>
            {topFive.map((rec, i) => (
              <div
                key={rec.sku}
                data-testid={`row-recommendation-${rec.sku}`}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 border-b border-border last:border-0',
                  'hover:bg-muted/30 transition-colors duration-100 animate-fade-in-up',
                  i === 0 && 'stagger-1',
                  i === 1 && 'stagger-2',
                  i === 2 && 'stagger-3',
                  i === 3 && 'stagger-4',
                  i === 4 && 'stagger-5',
                )}
              >
                <div className="w-14 shrink-0">
                  <span className="text-[10px] font-mono text-muted-foreground">{rec.sku}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{rec.product}</div>
                  <div className="text-[11px] text-muted-foreground">{rec.category}</div>
                </div>
                <div className="hidden sm:block w-8 shrink-0 text-center">
                  <span className="text-xs font-mono text-muted-foreground">{rec.base_stock}</span>
                </div>
                <div className="hidden sm:flex items-center gap-1 shrink-0">
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs font-mono font-semibold text-foreground">{rec.recommended_stock}</span>
                </div>
                <div className="w-36 shrink-0">
                  <AdjustmentBar value={rec.adjustment_pct} />
                </div>
                <div className="shrink-0">
                  <PriorityBadge priority={rec.priority} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generated at */}
      {recsData?.generated_at && (
        <div className="mt-3 text-[11px] font-mono text-muted-foreground text-right">
          Generated {new Date(recsData.generated_at).toLocaleString('en-GB')}
        </div>
      )}
    </div>
  );
}

function ErrorState({
  message,
  detail,
  onRetry,
}: {
  message: string;
  detail?: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <AlertTriangle className="w-6 h-6 text-destructive" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {detail && detail !== message && (
        <p className="text-xs text-muted-foreground/60 font-mono max-w-sm break-words">
          {detail}
        </p>
      )}
      <button
        data-testid="button-retry"
        onClick={onRetry}
        className="text-xs text-primary hover:opacity-80 transition-opacity font-medium"
      >
        Try again
      </button>
    </div>
  );
}
