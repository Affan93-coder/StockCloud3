import { useState, useEffect } from 'react';
import { Clock, MapPin, Trash2, Search } from 'lucide-react';
import { useLocation } from 'wouter';
import { getCityHistory } from '@/hooks/use-city';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'weather-inventory-history';

export function History() {
  const [, setLocation] = useLocation();
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    setHistory(getCityHistory());
  }, []);

  const removeCity = (city: string) => {
    const updated = history.filter((c) => c !== city);
    setHistory(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const clearAll = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const navigateToCity = (city: string) => {
    try {
      localStorage.setItem('weather-inventory-city', city);
    } catch {
      // ignore
    }
    setLocation('/');
  };

  return (
    <div className="p-4 md:p-6 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-lg font-bold text-foreground tracking-tight">Recommendation History</h1>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">
            Recent city searches and session log
          </p>
        </div>
        {history.length > 0 && (
          <button
            data-testid="button-clear-history"
            onClick={clearAll}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-destructive border border-border hover:border-destructive/40 rounded transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all
          </button>
        )}
      </div>

      {/* Coming Soon Banner */}
      <div className="rounded-lg border border-primary/20 bg-primary/5 px-5 py-5 mb-8 animate-fade-in-up">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded bg-primary/15 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-1">Full History Coming Soon</h2>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-prose">
              Persistent recommendation history will store every weather-adjusted stock report with timestamps,
              trend analysis across cities, and exportable audit trails for retail operations teams.
              Currently showing your recent city searches from this session.
            </p>
          </div>
        </div>
      </div>

      {/* Recent searches */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground">Recent City Searches</span>
          <span className="text-[11px] font-mono text-muted-foreground">— {history.length} entries</span>
        </div>

        {history.length === 0 ? (
          <div
            className="rounded-lg border border-dashed border-border flex flex-col items-center justify-center py-14 text-center"
            data-testid="empty-state-history"
          >
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <Search className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground mb-1">No searches yet</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Search for a city on the Dashboard to start tracking your recommendation history here.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-card-border bg-card overflow-hidden">
            {history.map((city, i) => (
              <div
                key={city}
                data-testid={`row-history-${i}`}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 border-b border-border last:border-0',
                  'hover:bg-muted/20 transition-colors animate-fade-in-up'
                )}
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className="w-6 h-6 rounded bg-muted flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
                <span
                  className="flex-1 text-sm font-medium text-foreground font-mono"
                  data-testid={`text-history-city-${i}`}
                >
                  {city}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    data-testid={`button-go-to-city-${i}`}
                    onClick={() => navigateToCity(city)}
                    className="px-3 py-1.5 text-xs font-medium text-primary hover:opacity-80 border border-primary/30 hover:border-primary/60 rounded transition-colors"
                  >
                    Search
                  </button>
                  <button
                    data-testid={`button-remove-history-${i}`}
                    onClick={() => removeCity(city)}
                    className="p-1.5 text-muted-foreground hover:text-destructive transition-colors rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Planned features */}
      <div className="rounded-lg border border-card-border bg-card p-5 animate-fade-in-up stagger-3">
        <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-4">Planned Features</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {PLANNED_FEATURES.map((f, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-3 rounded bg-muted/40 border border-border"
              data-testid={`card-planned-feature-${i}`}
            >
              <f.icon className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-foreground mb-0.5">{f.title}</div>
                <div className="text-[11px] text-muted-foreground leading-relaxed">{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const PLANNED_FEATURES = [
  {
    icon: Clock,
    title: 'Time-series snapshots',
    desc: 'Hourly recommendation logs with weather correlation graphs',
  },
  {
    icon: MapPin,
    title: 'Multi-city comparison',
    desc: 'Side-by-side stock adjustments across store locations',
  },
  {
    icon: Search,
    title: 'Audit trail export',
    desc: 'Download CSV reports for inventory compliance reviews',
  },
];
