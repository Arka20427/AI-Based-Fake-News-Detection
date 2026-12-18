import React from 'react';
import { Server, X } from 'lucide-react';
import { ApiConfig } from '../types/detector';

interface ApiConnectViewProps {
  apiConfig: ApiConfig;
  onUpdateApiConfig: (next: ApiConfig) => void;
  onClose?: () => void;
}

export const ApiConnectView: React.FC<ApiConnectViewProps> = ({
  apiConfig,
  onUpdateApiConfig,
  onClose,
}) => {
  return (
    <section
      className="w-full rounded-2xl border p-6 shadow-xl"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5" style={{ color: 'var(--accent-ink)' }} />
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold">
              Model Server
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Switch between built-in Mock Mode and the Live Python ML Endpoint.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Close Model Server settings"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <label
          className="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5"
          style={{
            backgroundColor: !apiConfig.useRemoteApi ? 'var(--bg-subtle)' : 'var(--bg-inset)',
            borderColor: !apiConfig.useRemoteApi ? 'var(--accent-ink)' : 'var(--border-hairline)',
          }}
        >
          <input
            type="radio"
            name="engine-mode"
            checked={!apiConfig.useRemoteApi}
            onChange={() => onUpdateApiConfig({ ...apiConfig, useRemoteApi: false })}
            className="mt-1"
          />
          <div>
            <div className="text-sm font-semibold">Mock Mode (Built-in Heuristic)</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Zero-setup client-side scoring with lexical attribution, sensationalism metrics, and wire-service cues.
            </div>
          </div>
        </label>

        <label
          className="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5"
          style={{
            backgroundColor: apiConfig.useRemoteApi ? 'var(--bg-subtle)' : 'var(--bg-inset)',
            borderColor: apiConfig.useRemoteApi ? 'var(--accent-ink)' : 'var(--border-hairline)',
          }}
        >
          <input
            type="radio"
            name="engine-mode"
            checked={apiConfig.useRemoteApi}
            onChange={() => onUpdateApiConfig({ ...apiConfig, useRemoteApi: true })}
            className="mt-1"
          />
          <div>
            <div className="text-sm font-semibold">Live Python ML Endpoint (FastAPI / Flask)</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Sends POST JSON requests to the WELFake + IFND SVM verification endpoint.
            </div>
          </div>
        </label>
      </div>
    </section>
  );
};
