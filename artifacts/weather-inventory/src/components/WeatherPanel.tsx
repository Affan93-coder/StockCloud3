import { Droplets, Wind, Thermometer, Clock } from 'lucide-react';
import type { WeatherData } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';

interface WeatherPanelProps {
  weather: WeatherData;
  className?: string;
}

export function WeatherPanel({ weather, className }: WeatherPanelProps) {
  const formattedTime = new Date(weather.timestamp).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border border-card-border bg-card p-5',
        className
      )}
      data-testid="panel-weather"
    >
      {/* Subtle gradient backdrop */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />

      <div className="relative flex items-start justify-between gap-4">
        {/* Left: main temp + location */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-xs font-mono uppercase tracking-widest text-muted-foreground"
              data-testid="text-weather-location"
            >
              {weather.city}, {weather.country}
            </span>
          </div>

          <div className="flex items-end gap-3 mb-3">
            <span
              className="text-5xl font-bold text-foreground leading-none tracking-tight"
              data-testid="text-weather-temperature"
            >
              {Math.round(weather.temperature)}°
            </span>
            <div className="mb-1">
              <div className="text-sm font-medium text-foreground capitalize" data-testid="text-weather-description">
                {weather.description}
              </div>
              <div className="text-xs text-muted-foreground">
                Feels like {Math.round(weather.feels_like)}°C
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-4 flex-wrap">
            <Stat icon={Droplets} label="Humidity" value={`${weather.humidity}%`} testId="text-weather-humidity" />
            <Stat icon={Wind} label="Wind" value={`${weather.wind_speed} m/s`} testId="text-weather-wind" />
            <Stat icon={Thermometer} label="Condition" value={weather.condition} testId="text-weather-condition" />
            <Stat icon={Clock} label="Updated" value={formattedTime} testId="text-weather-updated" />
          </div>
        </div>

        {/* Right: weather icon */}
        <div className="shrink-0">
          <img
            src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
            alt={weather.description}
            data-testid="img-weather-icon"
            className="w-16 h-16 object-contain"
            style={{ filter: 'drop-shadow(0 0 8px rgba(59,130,246,0.3))' }}
          />
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  testId,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  testId: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="w-3.5 h-3.5 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">{label}:</span>
      <span className="text-xs font-mono font-semibold text-foreground" data-testid={testId}>
        {value}
      </span>
    </div>
  );
}
