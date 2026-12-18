import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { ApiConnectView } from './components/ApiConnectView';
import { AnalyzerWorkspace } from './components/AnalyzerWorkspace';
import { BatchHistoryView } from './components/BatchHistoryView';
import { CorpusModelsView } from './components/CorpusModelsView';
import { CyberCellReportView } from './components/CyberCellReportView';
import { ActiveTab, Header } from './components/Header';
import { IndianNewsFeedView } from './components/IndianNewsFeedView';
import {
  HEALTH_URL,
  NEWS_FEED_URL,
  NEWS_SOURCES_URL,
  VERIFY_URL,
  resolveVerifyUrl,
} from './config/apiConfig';
import {
  analyzeNewsArticle,
  crossCheckIndianNewspapers,
  runLocalInference,
} from './services/verifyApi';
import {
  ApiConfig,
  MatchedArticle,
  ModelId,
  PredictionResult,
  SampleArticle,
} from './types/detector';
import { toIsoDateString } from './utils/dateFormat';

const HISTORY_STORAGE_KEY = 'veritasml_prediction_history_v1';
const THEME_STORAGE_KEY = 'veritasml_theme_dark';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('analyzer');
  const [isModelServerOpen, setIsModelServerOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'true';
  });

  const [selectedModel, setSelectedModel] = useState<ModelId>('distilbert');
  const [headline, setHeadline] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [incidentDate, setIncidentDate] = useState<string>('');

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);

  const [crossCheckMatches, setCrossCheckMatches] = useState<MatchedArticle[]>([]);
  const [isCrossChecking, setIsCrossChecking] = useState(false);
  const [crossCheckStatus, setCrossCheckStatus] = useState<string | null>(null);
  const [scrollNav, setScrollNav] = useState<{ canScrollUp: boolean; canScrollDown: boolean }>({
    canScrollUp: false,
    canScrollDown: false,
  });

  useEffect(() => {
    const updateScrollNav = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const y = Math.max(window.scrollY, doc.scrollTop);
      setScrollNav({
        canScrollUp: maxScroll > 16 && y > 16,
        canScrollDown: maxScroll > 16 && y < maxScroll - 16,
      });
    };

    updateScrollNav();
    window.addEventListener('scroll', updateScrollNav, { passive: true });
    window.addEventListener('resize', updateScrollNav);
    const observer = new ResizeObserver(updateScrollNav);
    observer.observe(document.body);
    observer.observe(document.documentElement);

    return () => {
      window.removeEventListener('scroll', updateScrollNav);
      window.removeEventListener('resize', updateScrollNav);
      observer.disconnect();
    };
  }, [activeTab, result, crossCheckMatches.length, isAnalyzing]);

  const [history, setHistory] = useState<PredictionResult[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as PredictionResult[]) : [];
    } catch {
      return [];
    }
  });

  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => ({
    useRemoteApi: import.meta.env.VITE_USE_MOCK_DATA !== 'true',
    endpointUrl: VERIFY_URL,
    timeoutMs: 10000,
  }));

  const handleUpdateApiConfig = useCallback((next: ApiConfig) => {
    setApiConfig({
      ...next,
      endpointUrl: resolveVerifyUrl(next.endpointUrl),
    });
  }, []);

  const hasWarmedBackendRef = useRef(false);

  useEffect(() => {
    if (hasWarmedBackendRef.current || !apiConfig.useRemoteApi) return;
    hasWarmedBackendRef.current = true;

    void Promise.allSettled([
      fetch(HEALTH_URL, { method: 'GET', cache: 'no-store' }),
      fetch(NEWS_SOURCES_URL, { method: 'GET', cache: 'no-store' }),
      fetch(NEWS_FEED_URL, { method: 'GET', cache: 'no-store' }),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(THEME_STORAGE_KEY, String(isDark));
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 50)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const handleAnalyze = async () => {
    if (!headline.trim() && !body.trim() && !sourceUrl.trim()) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setCrossCheckMatches([]);
    setCrossCheckStatus(null);
    try {
      const prediction = await analyzeNewsArticle(
        { headline, body, sourceUrl, incidentDate, modelId: selectedModel },
        apiConfig
      );
      setResult(prediction);
      if (prediction.matchedArticles && prediction.matchedArticles.length > 0) {
        setCrossCheckMatches(prediction.matchedArticles);
        setCrossCheckStatus(
          prediction.checkedSources
            ? `Corroborated across ${prediction.checkedSources} Indian newspaper servers`
            : 'Corroborated with Indian newspaper servers'
        );
      }
      setHistory((prev) => [prediction, ...prev].slice(0, 50));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message}. Check your Model Server settings or switch back to Mock Mode.`
          : 'Prediction failed.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCrossCheckIndianNews = async () => {
    if (!headline.trim()) return;
    setIsCrossChecking(true);
    try {
      const res = await crossCheckIndianNewspapers(headline, apiConfig);
      setCrossCheckMatches(res.matches);
      setCrossCheckStatus(
        res.mode === 'live-server'
          ? `Checked ${res.checkedSources} live Indian newspaper servers`
          : `Checked ${res.checkedSources} offline Indian fallback dispatches`
      );
    } finally {
      setIsCrossChecking(false);
    }
  };

  const handleLoadSample = (sample: SampleArticle) => {
    setHeadline(sample.headline);
    setBody(sample.body);
    setSourceUrl(sample.sourceUrl);
    setErrorMsg(null);
    setCrossCheckMatches([]);
    setCrossCheckStatus(null);
    const prediction = runLocalInference(
      sample.headline,
      sample.body,
      sample.sourceUrl,
      selectedModel,
      incidentDate
    );
    setResult(prediction);
  };

  const handleInspectFeedArticle = async (article: {
    headline: string;
    body: string;
    sourceUrl: string;
  }) => {
    setHeadline(article.headline);
    setBody(article.body);
    setSourceUrl(article.sourceUrl);
    setErrorMsg(null);
    setCrossCheckMatches([]);
    setCrossCheckStatus(null);
    const localPrediction = runLocalInference(
      article.headline,
      article.body,
      article.sourceUrl,
      selectedModel,
      incidentDate
    );
    setResult(localPrediction);
    setActiveTab('analyzer');

    if (apiConfig.useRemoteApi) {
      setIsAnalyzing(true);
      try {
        const livePrediction = await analyzeNewsArticle(
          {
            headline: article.headline,
            body: article.body,
            sourceUrl: article.sourceUrl,
            incidentDate,
            modelId: selectedModel,
          },
          apiConfig
        );
        setResult(livePrediction);
        setHistory((prev) => [livePrediction, ...prev].slice(0, 50));
      } catch {
        setHistory((prev) => [localPrediction, ...prev].slice(0, 50));
      } finally {
        setIsAnalyzing(false);
      }
    } else {
      setHistory((prev) => [localPrediction, ...prev].slice(0, 50));
    }
  };

  const handleClear = () => {
    setHeadline('');
    setBody('');
    setSourceUrl('');
    setIncidentDate('');
    setResult(null);
    setErrorMsg(null);
    setCrossCheckMatches([]);
    setCrossCheckStatus(null);
  };

  const handleRunBatch = async (headlines: string[]) => {
    const predictions: PredictionResult[] = [];
    for (const h of headlines) {
      const pred = await analyzeNewsArticle(
        { headline: h, body: '', sourceUrl: '', modelId: selectedModel },
        apiConfig
      );
      predictions.push(pred);
    }
    setHistory((prev) => [...predictions, ...prev].slice(0, 50));
  };

  const handleInspectResult = (item: PredictionResult) => {
    setHeadline(item.headline);
    setBody(item.body);
    setSourceUrl(item.sourceUrl ?? '');
    setIncidentDate(toIsoDateString(item.incidentDate));
    setSelectedModel(item.modelId);
    setResult(item);
    setCrossCheckMatches([]);
    setCrossCheckStatus(null);
    setActiveTab('analyzer');
  };

  useEffect(() => {
    if (!isModelServerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModelServerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModelServerOpen]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        apiConfig={apiConfig}
        historyCount={history.length}
        isModelServerOpen={isModelServerOpen}
        onOpenModelServer={() => setIsModelServerOpen((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'analyzer' && (
          <AnalyzerWorkspace
            headline={headline}
            body={body}
            sourceUrl={sourceUrl}
            incidentDate={incidentDate}
            selectedModel={selectedModel}
            useRemoteApi={apiConfig.useRemoteApi}
            isAnalyzing={isAnalyzing}
            errorMsg={errorMsg}
            result={result}
            onChangeHeadline={setHeadline}
            onChangeBody={setBody}
            onChangeSourceUrl={setSourceUrl}
            onChangeIncidentDate={(val) => setIncidentDate(toIsoDateString(val))}
            onChangeModel={setSelectedModel}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
            onAnalyze={handleAnalyze}
            crossCheckMatches={crossCheckMatches}
            isCrossChecking={isCrossChecking}
            crossCheckStatus={crossCheckStatus}
            onCrossCheckIndianNews={handleCrossCheckIndianNews}
            onReportCyberCell={() => setActiveTab('cybercell')}
          />
        )}

        {activeTab === 'indian-news' && (
          <IndianNewsFeedView
            apiConfig={apiConfig}
            onUpdateApiConfig={handleUpdateApiConfig}
            onInspectArticle={handleInspectFeedArticle}
          />
        )}

        {activeTab === 'cybercell' && (
          <CyberCellReportView lastResult={result} defaultIncidentDate={incidentDate} />
        )}

        {activeTab === 'models' && (
          <CorpusModelsView
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
          />
        )}

        {activeTab === 'batch' && (
          <BatchHistoryView
            history={history}
            onRunBatch={handleRunBatch}
            onInspectResult={handleInspectResult}
            onClearHistory={() => setHistory([])}
          />
        )}
      </main>

      {isModelServerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Model Server settings"
          onClick={() => setIsModelServerOpen(false)}
        >
          <div className="w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
            <ApiConnectView
              apiConfig={apiConfig}
              onUpdateApiConfig={handleUpdateApiConfig}
              onClose={() => setIsModelServerOpen(false)}
            />
          </div>
        </div>
      )}

      <footer
        className="border-t py-4 text-center text-xs"
        style={{
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-muted)',
        }}
      >
        VeritasML Workbench · AI-Based Fake News Detection · India Bengali/English News Verification &amp; National Cyber Cell (1930) Desk
      </footer>

      {(scrollNav.canScrollUp || scrollNav.canScrollDown) && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
          {scrollNav.canScrollUp && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="group flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border opacity-85 shadow-md transition-all hover:scale-110 hover:opacity-100"
              style={{
                backgroundColor: 'var(--accent-ink)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent-contrast)',
              }}
              aria-label="Scroll to top"
              title="Scroll up"
            >
              <ArrowUp className="h-4 w-4 transition-transform group-hover:-translate-y-0.5" />
            </button>
          )}
          {scrollNav.canScrollDown && (
            <button
              type="button"
              onClick={() =>
                window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
              }
              className="group flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border opacity-85 shadow-md transition-all hover:scale-110 hover:opacity-100"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              aria-label="Scroll to bottom"
              title="Scroll down"
            >
              <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
