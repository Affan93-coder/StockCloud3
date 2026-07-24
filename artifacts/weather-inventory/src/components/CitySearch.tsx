import { useState, useRef } from 'react';
import { Search, MapPin, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CitySearchProps {
  city: string;
  onSearch: (city: string) => void;
  isLoading?: boolean;
  className?: string;
}

export function CitySearch({ city, onSearch, isLoading, className }: CitySearchProps) {
  const [value, setValue] = useState(city);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onSearch(value.trim());
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn('flex items-center gap-2', className)}
      data-testid="form-city-search"
    >
      <div className="relative flex-1">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter city name..."
          data-testid="input-city-search"
          className={cn(
            'w-full pl-9 pr-3 py-2.5 bg-card border border-card-border rounded text-sm font-medium text-foreground',
            'placeholder:text-muted-foreground',
            'focus:outline-none focus:ring-1 focus:ring-ring focus:border-primary',
            'transition-colors duration-150 font-mono'
          )}
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <button
        type="submit"
        data-testid="button-city-search-submit"
        disabled={isLoading || !value.trim()}
        className={cn(
          'flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground',
          'rounded text-sm font-semibold tracking-tight',
          'hover:opacity-90 transition-opacity duration-100',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'shrink-0'
        )}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Search className="w-4 h-4" />
        )}
        <span>Search</span>
      </button>
    </form>
  );
}
