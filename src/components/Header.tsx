import React from 'react';
import {
  Activity,
  Database,
  History,
  Moon,
  Newspaper,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ApiConfig } from '../types/detector';

export type ActiveTab = 'analyzer' | 'indian-news' | 'cybercell' | 'models' | 'batch';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  apiConfig: ApiConfig;
  historyCount: number;
  isModelServerOpen: boolean;
  onOpenModelServer: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'analyzer', label: 'Analyzer', icon: Activity },
  { id: 'indian-news', label: 'India News', icon: Newspaper },
  { id: 'cybercell', label: 'Cyber Cell 1930', icon: ShieldAlert },
  { id: 'models', label: 'Models', icon: Database },
  { id: 'batch', label: 'History', icon: History },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  apiConfig,
  historyCount,
  isModelServerOpen,
  onOpenModelServer,
}) => {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: isDark ? 'rgba(12, 16, 23, 0.9)' : 'rgba(246, 244, 239, 0.92)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand Masthead */}
        <div className="flex items-center gap-3">
          <div
            className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl border shadow-xs"
            style={{
              backgroundColor: 'var(--accent-ink)',
              borderColor: 'var(--border-strong)',
              color: isDark ? '#0c1017' : '#ffffff',
            }}
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="brand-wordmark font-serif-editorial text-xl font-bold tracking-tight">
                SatyaPakh
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Real-Time News Verification
            </p>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Presented by Latverians Learners
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl border p-1 md:order-2 md:w-auto"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-[13px]"
                style={{
                  backgroundColor: isActive ? 'var(--accent-ink)' : 'transparent',
                  color: isActive ? (isDark ? '#0c1017' : '#ffffff') : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.id === 'batch' && historyCount > 0 && (
                  <span
                    className="font-mono-tech ml-0.5 rounded-full px-1.5 py-0.2 text-[10px]"
                    style={{
                      backgroundColor: isActive
                        ? 'rgba(255,255,255,0.22)'
                        : 'var(--bg-subtle)',
                      color: isActive ? (isDark ? '#0c1017' : '#ffffff') : 'var(--text-primary)',
                    }}
                  >
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Status, Model Server & Theme Toggle */}
        <div className="order-2 flex items-center gap-2 md:order-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: apiConfig.useRemoteApi ? 'var(--real-bg)' : 'var(--fake-bg)',
              borderColor: apiConfig.useRemoteApi ? 'var(--real-border)' : 'var(--fake-border)',
              color: apiConfig.useRemoteApi ? 'var(--real-text)' : 'var(--fake-text)',
            }}
            title={
              apiConfig.useRemoteApi
                ? `Connected to live ML endpoint (${apiConfig.endpointUrl})`
                : 'Mock Mode (Built-in Heuristic) active'
            }
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                style={{
                  backgroundColor: apiConfig.useRemoteApi ? '#10b981' : '#ef4444',
                }}
              />
              <span
                className="relative inline-flex h-2 w-2 rounded-full"
                style={{
                  backgroundColor: apiConfig.useRemoteApi ? '#10b981' : '#ef4444',
                }}
              />
            </span>
            <span className="whitespace-nowrap">
              {apiConfig.useRemoteApi ? 'API Connected' : 'Mock Mode'}
            </span>
          </span>

          <button
            type="button"
            onClick={onOpenModelServer}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: isModelServerOpen ? 'var(--accent-ink)' : 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: isModelServerOpen ? (isDark ? '#0c1017' : '#ffffff') : 'var(--text-secondary)',
            }}
            title="Configure Mock Mode or Live Python ML Endpoint"
          >
            <Server className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Model Server</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label={isDark ? 'Switch to light editorial mode' : 'Switch to dark newsroom mode'}
            title={isDark ? 'Switch to light editorial mode' : 'Switch to dark newsroom mode'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
