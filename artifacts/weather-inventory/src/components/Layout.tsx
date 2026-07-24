import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard,
  ListFilter,
  Grid3X3,
  Clock,
  Zap,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/recommendations', label: 'Recommendations', icon: ListFilter },
  { href: '/categories', label: 'Categories', icon: Grid3X3 },
  { href: '/history', label: 'History', icon: Clock },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-[100dvh] bg-background noise-overlay">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col w-56 bg-sidebar border-r border-sidebar-border transition-transform duration-200',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-sidebar-border">
          <div className="flex items-center justify-center w-7 h-7 rounded bg-primary">
            <Zap className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-sm font-bold text-sidebar-foreground tracking-tight leading-none">StockSignal</div>
            <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest mt-0.5">Weather Intel</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5" data-testid="sidebar-nav">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = location === href;
            return (
              <Link
                key={href}
                href={href}
                data-testid={`nav-link-${label.toLowerCase()}`}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded text-sm font-medium transition-colors duration-100',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-foreground border border-sidebar-border'
                    : 'text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                )}
                onClick={() => setMobileOpen(false)}
              >
                <Icon
                  className={cn('w-4 h-4 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {label}
                {isActive && (
                  <span className="ml-auto w-1 h-1 rounded-full bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-sidebar-border">
          <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">
            v1.0.0 — Live Data
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col md:ml-56 min-w-0">
        {/* Mobile topbar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border md:hidden bg-sidebar">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-6 h-6 rounded bg-primary">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold text-foreground">StockSignal</span>
          </div>
          <button
            data-testid="button-mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-1.5 rounded hover:bg-sidebar-accent text-muted-foreground"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
