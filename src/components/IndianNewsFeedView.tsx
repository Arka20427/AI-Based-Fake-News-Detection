import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Globe2,
  Newspaper,
  Power,
  Radio,
  RefreshCw,
  ScanSearch,
  Server,
} from 'lucide-react';
import { INDIAN_NEWS_SOURCES } from '../data/indianNewspapers';
import { fetchIndianNewsFeed, wakeBackendServer } from '../services/verifyApi';
import { ApiConfig, IndianNewsArticle } from '../types/detector';

interface IndianNewsFeedViewProps {
  apiConfig: ApiConfig;
  onUpdateApiConfig?: (next: ApiConfig) => void;
  onInspectArticle: (article: { headline: string; body: string; sourceUrl: string }) => void;
}

export const IndianNewsFeedView: React.FC<IndianNewsFeedViewProps> = ({
  apiConfig,
  onUpdateApiConfig,
  onInspectArticle,
}) => {
  const [language, setLanguage] = useState<'all' | 'bn' | 'en'>('all');
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [articles, setArticles] = useState<IndianNewsArticle[]>([]);
  const [serverStatus, setServerStatus] = useState<Record<string, string>>({});
  const [feedMode, setFeedMode] = useState<'live-server' | 'fallback'>('fallback');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStartingServer, setIsStartingServer] = useState(false);

  const apiConfigRef = useRef(apiConfig);
  apiConfigRef.current = apiConfig;
  const onUpdateApiConfigRef = useRef(onUpdateApiConfig);
  onUpdateApiConfigRef.current = onUpdateApiConfig;
  const requestIdRef = useRef(0);

  const fetchFeed = useCallback(
    async (lang: 'all' | 'bn' | 'en', sourceId: string) => {
      const requestId = ++requestIdRef.current;
      const currentConfig = apiConfigRef.current;
      setIsLoading(true);
      try {
        const res = await fetchIndianNewsFeed(
          { language: lang, sourceId: sourceId || undefined },
          currentConfig
        );
        if (requestId !== requestIdRef.current) return;
        setArticles(res.articles);
        setServerStatus(res.serverStatus);
        setFeedMode(res.mode);
        setStatusNote(res.errorNote ?? null);
        if (
          res.mode === 'live-server' &&
          res.resolvedBaseUrl &&
          currentConfig.endpointUrl !== `${res.resolvedBaseUrl}/api/verify`
        ) {
          onUpdateApiConfigRef.current?.({
            ...currentConfig,
            endpointUrl: `${res.resolvedBaseUrl}/api/verify`,
          });
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const handleRefreshFeeds = () => {
    void fetchFeed(language, selectedSourceId);
  };

  const handleTurnOnServer = async () => {
    setIsStartingServer(true);
    setStatusNote(null);
    const currentConfig = apiConfigRef.current;
    let activeConfig = currentConfig;
    try {
      const { resolvedBaseUrl } = await wakeBackendServer(currentConfig);
      const nextEndpoint = `${resolvedBaseUrl}/api/verify`;
      if (!currentConfig.useRemoteApi || currentConfig.endpointUrl !== nextEndpoint) {
        activeConfig = {
          ...currentConfig,
          useRemoteApi: true,
          endpointUrl: nextEndpoint,
        };
        apiConfigRef.current = activeConfig;
        onUpdateApiConfigRef.current?.(activeConfig);
      }
      await fetchFeed(language, selectedSourceId);
    } catch (err) {
      setFeedMode('fallback');
      setStatusNote(
        err instanceof Error
          ? `Could not wake news server (${err.message}). Showing offline Indian newspaper samples.`
          : 'Could not wake news server. Showing offline Indian newspaper samples.'
      );
    } finally {
      setIsStartingServer(false);
    }
  };

  useEffect(() => {
    void fetchFeed(language, selectedSourceId);
  }, [language, selectedSourceId, fetchFeed]);

  const totalCount = INDIAN_NEWS_SOURCES.length;
  const bnCount = INDIAN_NEWS_SOURCES.filter((s) => s.language === 'bn').length;
  const enCount = INDIAN_NEWS_SOURCES.filter((s) => s.language === 'en').length;

  const visibleSources = INDIAN_NEWS_SOURCES.filter(
    (s) => language === 'all' || s.language === language
  );

  return (
    <div className="space-y-6">
      {/* Header & Server Controls */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Newspaper className="h-5 w-5" style={{ color: 'var(--accent-ink)' }} />
              <h1 className="font-serif-editorial text-2xl font-semibold">
                India Bengali &amp; English Newspaper Servers
              </h1>
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Connects via FastAPI <code className="font-mono-tech">GET /news/feed</code> to official RSS servers of India&apos;s leading Bengali &amp; English dailies for live headline verification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor:
                  feedMode === 'live-server' ? 'var(--real-bg)' : 'var(--uncertain-bg)',
                borderColor:
                  feedMode === 'live-server' ? 'var(--real-border)' : 'var(--uncertain-border)',
                color:
                  feedMode === 'live-server' ? 'var(--real-text)' : 'var(--uncertain-text)',
              }}
            >
              <Radio className="h-3.5 w-3.5" />
              {feedMode === 'live-server' ? 'Live RSS Server Connected' : 'Offline Fallback Dispatches'}
            </span>

            <button
              type="button"
              onClick={handleTurnOnServer}
              disabled={isLoading || isStartingServer}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-opacity disabled:opacity-50"
              style={{
                backgroundColor:
                  feedMode === 'live-server' ? 'var(--real-bg)' : 'var(--real-bar)',
                borderColor:
                  feedMode === 'live-server' ? 'var(--real-border)' : 'var(--real-bar)',
                color: feedMode === 'live-server' ? 'var(--real-text)' : '#ffffff',
              }}
              title="Wake up the FastAPI server and connect live Indian newspaper RSS feeds"
            >
              <Power className={`h-3.5 w-3.5 ${isStartingServer ? 'animate-pulse' : ''}`} />
              <span>
                {isStartingServer
                  ? 'Starting Server...'
                  : feedMode === 'live-server'
                    ? 'Server On'
                    : 'Turn On Server'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleRefreshFeeds}
              disabled={isLoading || isStartingServer}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-opacity disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent-ink)',
                color: 'var(--accent-contrast)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Fetching Servers...' : 'Refresh Feeds'}</span>
            </button>
          </div>
        </div>

        {/* Language & Source Filter */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Indian Dailies (${totalCount})` },
              { id: 'bn', label: `Bengali · বাংলা (${bnCount})` },
              { id: 'en', label: `English (${enCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setLanguage(tab.id);
                setSelectedSourceId('');
              }}
              className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: language === tab.id ? 'var(--accent-ink)' : 'var(--bg-inset)',
                borderColor: language === tab.id ? 'var(--accent-ink)' : 'var(--border-hairline)',
                color: language === tab.id ? 'var(--accent-contrast)' : 'var(--text-secondary)',
              }}
            >
              {tab.label}
            </button>
          ))}

          {selectedSourceId && (
            <button
              type="button"
              onClick={() => setSelectedSourceId('')}
              className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Clear Source Filter
            </button>
          )}
        </div>

        {/* Newspaper Server Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSources.map((src) => {
            const isSelected = selectedSourceId === src.id;
            const liveState = serverStatus[src.id];
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => setSelectedSourceId(isSelected ? '' : src.id)}
                className="flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all"
                style={{
                  backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg-inset)',
                  borderColor: isSelected ? 'var(--accent-ink)' : 'var(--border-hairline)',
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold">{src.name}</span>
                    <span
                      className="font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {src.language === 'bn' ? 'BN' : 'EN'}
                    </span>
                  </div>
                  {src.nativeName && (
                    <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {src.nativeName}
                    </div>
                  )}
                  <div className="font-mono-tech mt-1 truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {src.domain} · {src.headquarters}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Server
                    className="h-3.5 w-3.5"
                    style={{
                      color:
                        liveState === 'ok'
                          ? 'var(--real-bar)'
                          : liveState === 'error'
                            ? 'var(--fake-bar)'
                            : 'var(--text-muted)',
                    }}
                  />
                  <span className="font-mono-tech text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {liveState === 'ok' ? 'ONLINE' : liveState === 'error' ? 'TIMEOUT' : src.trustTier.split(' ')[0]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {statusNote && (
          <div
            className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs"
            style={{
              backgroundColor: 'var(--uncertain-bg)',
              borderColor: 'var(--uncertain-border)',
              color: 'var(--uncertain-text)',
            }}
          >
            {statusNote} Start the FastAPI server (<code className="font-mono-tech">uvicorn backend.main:app --port 8000</code>) to stream live RSS feeds.
          </div>
        )}
      </section>

      {/* Live / Fetched Articles List */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold">
              Verified Newsroom Dispatches ({articles.length})
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Click &quot;Inspect in Analyzer&quot; on any Bengali or English headline to run ML classification &amp; token attribution.
            </p>
          </div>
        </div>

        {articles.length === 0 ? (
          <div
            className="rounded-xl border border-dashed py-12 text-center text-xs"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
          >
            No articles matched the selected newspaper filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {articles.map((art) => (
              <article
                key={art.id}
                className="flex flex-col justify-between rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {art.publisher}
                        {art.nativePublisher ? ` (${art.nativePublisher})` : ''}
                      </span>
                      <span
                        className="font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                        style={{
                          backgroundColor: 'var(--real-bg)',
                          color: 'var(--real-text)',
                        }}
                      >
                        {art.language === 'bn' ? 'বাংলা' : 'English'}
                      </span>
                    </div>
                    <span className="font-mono-tech text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {art.published}
                    </span>
                  </div>

                  <h3 className="font-serif-editorial mb-2 text-base font-semibold leading-snug">
                    {art.title}
                  </h3>

                  {art.summary && (
                    <p
                      className="mb-3 line-clamp-3 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {art.summary}
                    </p>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
                  <a
                    href={art.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    <span>Open Source</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      onInspectArticle({
                        headline: art.title,
                        body: art.summary,
                        sourceUrl: art.link,
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-ink)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    <ScanSearch className="h-3.5 w-3.5" />
                    <span>Inspect in Analyzer</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
