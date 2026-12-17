import React, { useState } from 'react';
import { Check, Copy, Newspaper, PlugZap, Server, Terminal } from 'lucide-react';
import { INDIAN_NEWS_SOURCES } from '../data/indianNewspapers';
import { ApiConfig } from '../types/detector';

interface ApiConnectViewProps {
  apiConfig: ApiConfig;
  onUpdateApiConfig: (next: ApiConfig) => void;
}

const FASTAPI_SNIPPET = `# Run the included FastAPI backend from ./backend:
#   pip install -r backend/requirements.txt
#   uvicorn backend.main:app --reload --port 8000
#
# backend/main.py loads:
#   - backend/models/Welfake_svm_model.joblib
#   - backend/models/ifnd_svm_model.joblib
# Plus live Indian English & Bengali Newspaper RSS Servers:
#   GET  /news/sources?language=all|en|bn
#   GET  /news/feed?language=all|en|bn&source_id=...
#   POST /news/cross-check

POST /api/verify
Content-Type: application/json

{
  "title": "Reserve Bank of India Issues Updated Guidelines on Digital Payment Fraud",
  "body": "NEW DELHI - The Reserve Bank of India directed banks to coordinate with 1930...",
  "url": "https://www.thehindu.com/...",
  "incident_date": "2026-12-18"
}

# Response (200 OK):
{
  "headline": "Reserve Bank of India Issues Updated Guidelines on Digital Payment Fraud",
  "verdict": "REAL",
  "confidence": 96.4,
  "real_prob": 0.964,
  "fake_prob": 0.036,
  "model_breakdown": { "WELFake": 0.91, "IFND": 0.95 },
  "summary": "The WELFake + IFND SVM ensemble & Indian newspaper verifier classified this claim as REAL (96.4% confidence).",
  "source_trust_note": "Verified Indian newspaper domain: The Hindu (Legacy Broadsheet).",
  "news_summary": "Corroborated by The Hindu...",
  "indian_context": true,
  "matched_articles": [
    {
      "title": "Related reporting headline",
      "publisher": "The Hindu",
      "language": "en",
      "link": "https://www.thehindu.com/",
      "published": "Fri, 18 Dec 2026 10:00:00 GMT",
      "similarity": 64.0
    }
  ]
}`;

export const ApiConnectView: React.FC<ApiConnectViewProps> = ({
  apiConfig,
  onUpdateApiConfig,
}) => {
  const [copied, setCopied] = useState(false);
  const [pingStatus, setPingStatus] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [newsServerPing, setNewsServerPing] = useState<string | null>(null);
  const [isTestingNews, setIsTestingNews] = useState(false);

  const newsBaseUrl = (apiConfig.endpointUrl.trim() || 'http://localhost:8000/api/verify')
    .replace(/\/(?:api\/verify|predict)\/?$/, '')
    .replace(/\/$/, '');

  const handleCopySnippet = async () => {
    await navigator.clipboard.writeText(FASTAPI_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleTestNewsServers = async () => {
    setIsTestingNews(true);
    setNewsServerPing(null);
    try {
      const res = await fetch(`${newsBaseUrl}/news/feed?language=all&limit=12`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        count?: number;
        serverStatus?: Record<string, string>;
      };
      const onlineCount = Object.values(data.serverStatus ?? {}).filter((v) => v === 'ok').length;
      setNewsServerPing(
        `Indian Newspaper Server API Online! ${onlineCount}/${INDIAN_NEWS_SOURCES.length} English & Bengali servers responded (${data.count ?? 0} live dispatches loaded).`
      );
    } catch (err) {
      setNewsServerPing(
        `Could not reach ${newsBaseUrl}/news/feed (${err instanceof Error ? err.message : 'Network error'}). Start the FastAPI server to stream live English & Bengali RSS feeds.`
      );
    } finally {
      setIsTestingNews(false);
    }
  };

  const handleTestEndpoint = async () => {
    setIsTesting(true);
    setPingStatus(null);
    try {
      const res = await fetch(apiConfig.endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Reuters test headline on fiscal budget',
          body: 'Confirmed by ministry officials on Monday.',
          url: '',
          incident_date: '',
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setPingStatus(`Connected! Received payload: ${JSON.stringify(data)}`);
    } catch (err) {
      setPingStatus(
        `Could not reach ${apiConfig.endpointUrl} (${err instanceof Error ? err.message : 'Network error'}). Ensure the FastAPI backend is running with CORS enabled, or switch to Mock mode.`
      );
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Inference Mode & Endpoint Settings */}
      <section
        className="rounded-2xl border p-6 shadow-xs lg:col-span-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-4 flex items-center gap-2">
          <PlugZap className="h-5 w-5" style={{ color: 'var(--accent-ink)' }} />
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold">
              ML Backend Integration
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Run standalone in-browser NLP heuristics or connect your trained Python model API.
            </p>
          </div>
        </div>

        <div className="mb-5 space-y-2.5">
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

        <div className="mb-4">
          <label
            htmlFor="api-endpoint"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Server className="h-3.5 w-3.5" />
            Prediction Endpoint URL
          </label>
          <input
            id="api-endpoint"
            type="url"
            value={apiConfig.endpointUrl}
            onChange={(e) => onUpdateApiConfig({ ...apiConfig, endpointUrl: e.target.value })}
            placeholder="http://localhost:8000/api/verify"
            className="font-mono-tech w-full rounded-xl border px-3.5 py-2 text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <button
          type="button"
          disabled={isTesting || !apiConfig.endpointUrl.trim()}
          onClick={handleTestEndpoint}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bg-inset)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <PlugZap className="h-3.5 w-3.5" />
          <span>{isTesting ? 'Pinging Endpoint...' : 'Test POST /api/verify Connection'}</span>
        </button>

        <button
          type="button"
          disabled={isTestingNews}
          onClick={handleTestNewsServers}
          className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bg-inset)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <Newspaper className="h-3.5 w-3.5" />
          <span>
            {isTestingNews
              ? 'Checking EN & BN Newspaper Servers...'
              : `Test India English & Bengali Newspaper API (${INDIAN_NEWS_SOURCES.length} Servers)`}
          </span>
        </button>

        {pingStatus && (
          <div
            className="font-mono-tech mt-3 rounded-xl border p-3 text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            {pingStatus}
          </div>
        )}

        {newsServerPing && (
          <div
            className="font-mono-tech mt-2.5 rounded-xl border p-3 text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            {newsServerPing}
          </div>
        )}
      </section>

      {/* Ready-to-run FastAPI Python Bridge */}
      <section
        className="rounded-2xl border p-6 shadow-xs lg:col-span-7"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5" style={{ color: 'var(--accent-ink)' }} />
            <div>
              <h3 className="font-serif-editorial text-xl font-semibold">
                FastAPI Model Server Contract
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Matches <code className="font-mono-tech">backend/main.py</code> serving the trained WELFake &amp; IFND SVM models
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySnippet}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Contract'}</span>
          </button>
        </div>

        <pre
          className="font-mono-tech overflow-x-auto rounded-xl border p-4 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-inset)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <code>{FASTAPI_SNIPPET}</code>
        </pre>
      </section>
    </div>
  );
};
