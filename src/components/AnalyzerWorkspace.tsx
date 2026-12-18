import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Cpu,
  ExternalLink,
  FileText,
  FileWarning,
  Globe,
  HelpCircle,
  Newspaper,
  PhoneCall,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { MODEL_BENCHMARKS, SAMPLE_ARTICLES } from '../data/corpusData';
import { MatchedArticle, ModelId, PredictionResult, SampleArticle } from '../types/detector';
import { formatDateDDMMYYYY } from '../utils/dateFormat';
import { detectIndianContext } from '../utils/indianContext';

interface AnalyzerWorkspaceProps {
  headline: string;
  body: string;
  sourceUrl: string;
  incidentDate: string;
  selectedModel: ModelId;
  useRemoteApi: boolean;
  isAnalyzing: boolean;
  errorMsg: string | null;
  result: PredictionResult | null;
  onChangeHeadline: (val: string) => void;
  onChangeBody: (val: string) => void;
  onChangeSourceUrl: (val: string) => void;
  onChangeIncidentDate: (val: string) => void;
  onChangeModel: (model: ModelId) => void;
  onLoadSample: (sample: SampleArticle) => void;
  onClear: () => void;
  onAnalyze: () => void;
  crossCheckMatches: MatchedArticle[];
  isCrossChecking: boolean;
  crossCheckStatus: string | null;
  onCrossCheckIndianNews: () => void;
  onReportCyberCell: () => void;
}

export const AnalyzerWorkspace: React.FC<AnalyzerWorkspaceProps> = ({
  headline,
  body,
  sourceUrl,
  incidentDate,
  selectedModel,
  useRemoteApi,
  isAnalyzing,
  errorMsg,
  result: rawResult,
  onChangeHeadline,
  onChangeBody,
  onChangeSourceUrl,
  onChangeIncidentDate,
  onChangeModel,
  onLoadSample,
  onClear,
  onAnalyze,
  crossCheckMatches: rawCrossCheckMatches,
  isCrossChecking,
  crossCheckStatus: rawCrossCheckStatus,
  onCrossCheckIndianNews,
  onReportCyberCell,
}) => {
  const [showShortHeadlineWarning, setShowShortHeadlineWarning] = React.useState(false);
  const [copiedHelpline, setCopiedHelpline] = React.useState(false);
  const [showSamples, setShowSamples] = React.useState(true);
  const [showCyberSteps, setShowCyberSteps] = React.useState(true);
  const [showEvidencePanel, setShowEvidencePanel] = React.useState(true);
  const [clearedSnapshot, setClearedSnapshot] = React.useState<{
    result: PredictionResult | null;
    matches: MatchedArticle[];
    status: string | null;
  } | null>(null);

  const hasInputs = Boolean(headline.trim() || body.trim() || sourceUrl.trim());

  React.useEffect(() => {
    if (!hasInputs && (rawResult || rawCrossCheckMatches.length > 0 || rawCrossCheckStatus)) {
      setClearedSnapshot({
        result: rawResult,
        matches: rawCrossCheckMatches,
        status: rawCrossCheckStatus,
      });
    } else if (
      (!rawResult && rawCrossCheckMatches.length === 0 && !rawCrossCheckStatus) ||
      (hasInputs && clearedSnapshot && rawResult !== clearedSnapshot.result)
    ) {
      setClearedSnapshot(null);
    }
  }, [hasInputs, rawResult, rawCrossCheckMatches, rawCrossCheckStatus, clearedSnapshot]);

  const result =
    hasInputs && (!clearedSnapshot || rawResult !== clearedSnapshot.result) ? rawResult : null;
  const crossCheckMatches =
    hasInputs && (!clearedSnapshot || rawCrossCheckMatches !== clearedSnapshot.matches)
      ? rawCrossCheckMatches
      : [];
  const crossCheckStatus =
    hasInputs && (!clearedSnapshot || rawCrossCheckStatus !== clearedSnapshot.status)
      ? rawCrossCheckStatus
      : null;
  const wordCount = `${headline} ${body}`.trim()
    ? `${headline} ${body}`.trim().split(/\s+/).length
    : 0;
  const headlineWordCount = headline.trim() ? headline.trim().split(/\s+/).length : 0;

  const activeBenchmark =
    MODEL_BENCHMARKS.find((m) => m.id === selectedModel) ?? MODEL_BENCHMARKS[0];
  const displayedIncidentDate = formatDateDDMMYYYY(result?.incidentDate);
  const isVerifiedLiveResult =
    result?.engineMode === 'svm-ensemble' &&
    (result.verdict === 'REAL' || result.realProbability >= 65);
  const matchedArticles = result?.matchedArticles ?? [];
  const canShowVerifiedSources = isVerifiedLiveResult && matchedArticles.length > 0;
  const isFakeClassification = Boolean(
    result && (result.verdict === 'FAKE' || result.realProbability < 45)
  );
  const indianContextCheck = detectIndianContext(
    [
      headline,
      body,
      result?.headline,
      result?.body,
      result?.summary,
      result?.newsSummary,
      result?.sourceTrustNote,
      ...(result?.keySignals.map((signal) => signal.label) ?? []),
      ...(result?.matchedArticles?.map((article) => article.publisher) ?? []),
    ],
    [
      sourceUrl,
      result?.sourceUrl,
      ...(result?.matchedArticles?.map((article) => article.link) ?? []),
    ]
  );
  const isIndianContext = Boolean(result?.indianContext || indianContextCheck.isIndian);
  const showIndianCyberCrimeNotice = Boolean(result && isFakeClassification && isIndianContext);

  const handleCopyHelpline = async () => {
    await navigator.clipboard.writeText('1930');
    setCopiedHelpline(true);
    setTimeout(() => setCopiedHelpline(false), 1800);
  };
  const handleAnalyze = () => {
    setShowShortHeadlineWarning(
      headlineWordCount < 20 && !body.trim() && !sourceUrl.trim()
    );
    onAnalyze();
  };
  const handleReset = () => {
    setShowShortHeadlineWarning(false);
    setClearedSnapshot(null);
    onClear();
  };

  const getVerdictStyle = (verdict: PredictionResult['verdict']) => {
    if (verdict === 'REAL') {
      return {
        bg: 'var(--real-bg)',
        border: 'var(--real-border)',
        text: 'var(--real-text)',
        bar: 'var(--real-bar)',
        label: 'Likely Real News',
        Icon: CheckCircle2,
      };
    }
    if (verdict === 'FAKE') {
      return {
        bg: 'var(--fake-bg)',
        border: 'var(--fake-border)',
        text: 'var(--fake-text)',
        bar: 'var(--fake-bar)',
        label: 'Likely Fake News',
        Icon: AlertTriangle,
      };
    }
    return {
      bg: 'var(--uncertain-bg)',
      border: 'var(--uncertain-border)',
      text: 'var(--uncertain-text)',
      bar: 'var(--uncertain-bar)',
      label: 'Borderline / Unverified',
      Icon: HelpCircle,
    };
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Column: Input Workbench */}
      <section className="space-y-4 lg:col-span-6">
        <div
          className="rounded-2xl border p-5 shadow-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-serif-editorial text-2xl font-semibold tracking-tight">
                News Claim Inspector
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Paste a headline and article lead to run credibility classification & token attribution.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* Preset Samples */}
          <div className="mb-4">
            <button
              type="button"
              onClick={() => setShowSamples((prev) => !prev)}
              className="mb-1.5 flex w-full cursor-pointer items-center justify-between text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
              aria-expanded={showSamples}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Load Corpus Sample
              </span>
              {showSamples ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            {showSamples && (
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_ARTICLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onLoadSample(sample)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          sample.expectedLabel === 'REAL' ? 'var(--real-bar)' : 'var(--fake-bar)',
                      }}
                    />
                    <span>{sample.tag}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Model Selector */}
          <div className="mb-4">
            {useRemoteApi ? (
              <div
                className="flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Cpu className="h-4 w-4" />
                SVM Ensemble (WELFake + IFND)
              </div>
            ) : (
              <>
            <label
              htmlFor="model-select"
              className="mb-1.5 flex items-center justify-between text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                Classifier Architecture
              </span>
              <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                WELFake Acc: {activeBenchmark.welfakeAccuracy}%
              </span>
            </label>
            <select
              id="model-select"
              value={selectedModel}
              onChange={(e) => onChangeModel(e.target.value as ModelId)}
              className="w-full cursor-pointer rounded-xl border px-3 py-2 text-sm font-medium outline-none"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {MODEL_BENCHMARKS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.architecture}
                </option>
              ))}
            </select>
              </>
            )}
          </div>

          {/* Headline Input */}
          <div className="mb-4">
            <label
              htmlFor="headline-input"
              className="mb-1.5 flex items-center justify-between text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Article Headline (Optional if URL or Body is provided)</span>
              <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                normalized_title input
              </span>
            </label>
            <textarea
              id="headline-input"
              rows={2}
              value={headline}
              onChange={(e) => {
                setShowShortHeadlineWarning(false);
                onChangeHeadline(e.target.value);
              }}
              placeholder="Paste or type the news headline here (English or বাংলা)..."
              className="font-serif-editorial w-full resize-y rounded-xl border px-3.5 py-2.5 text-base font-medium leading-snug outline-none transition-colors"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            {showShortHeadlineWarning && headlineWordCount < 20 && !body.trim() && (
              <p className="mt-1.5 text-xs" style={{ color: 'var(--fake-text)' }} role="status">
                This headline is under 20 words. Adding article body text can improve accuracy.
              </p>
            )}
          </div>

          {/* Body Input */}
          <div className="mb-4">
            <label
              htmlFor="body-input"
              className="mb-1.5 flex items-center justify-between text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Article Body / Excerpt (Optional, improves accuracy)
              </span>
              <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {wordCount} words
              </span>
            </label>
            <textarea
              id="body-input"
              rows={6}
              value={body}
              onChange={(e) => {
                if (e.target.value.trim()) setShowShortHeadlineWarning(false);
                onChangeBody(e.target.value);
              }}
              placeholder="Paste the article body or key paragraphs here (recommended for higher accuracy)..."
              className="w-full resize-y rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none transition-colors"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Source URL Input */}
          <div className="mb-5">
            <label
              htmlFor="source-url-input"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Globe className="h-3.5 w-3.5" />
              Source URL / Domain (Optional)
            </label>
            <input
              id="source-url-input"
              type="url"
              value={sourceUrl}
              onChange={(e) => onChangeSourceUrl(e.target.value)}
              placeholder="Paste the source article URL here (e.g., https://www.thehindu.com/...)..."
              className="font-mono-tech w-full rounded-xl border px-3.5 py-2 text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="mb-5">
            <label
              htmlFor="incident-date-input"
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              Incident Date (Optional)
            </label>
            <input
              id="incident-date-input"
              type="date"
              lang="en-GB"
              value={incidentDate}
              onChange={(e) => onChangeIncidentDate(e.target.value)}
              className="w-full rounded-xl border px-3.5 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {errorMsg && (
            <div
              className="mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--fake-bg)',
                borderColor: 'var(--fake-border)',
                color: 'var(--fake-text)',
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="button"
            disabled={
              isAnalyzing || (!headline.trim() && !body.trim() && !sourceUrl.trim())
            }
            onClick={handleAnalyze}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              backgroundColor: 'var(--accent-ink)',
              color: 'var(--accent-contrast)',
            }}
          >
            <ScanSearch className={`h-4 w-4 ${isAnalyzing ? 'animate-pulse' : ''}`} />
            <span>{isAnalyzing ? 'Running ML Classification...' : 'Analyze Credibility'}</span>
          </button>
        </div>
      </section>

      {/* Right Column: Forensic Results */}
      <section className="min-w-0 space-y-4 lg:col-span-6">
        {!result ? (
          <div
            className="flex min-h-[460px] flex-col items-center justify-center rounded-2xl border border-dashed p-8 text-center"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--accent-ink)',
              }}
            >
              <ScanSearch className="h-7 w-7" />
            </div>
            <h2 className="font-serif-editorial mb-1 text-xl font-semibold">
              Ready for Credibility Inspection
            </h2>
            <p className="max-w-md text-sm" style={{ color: 'var(--text-muted)' }}>
              Choose a sample article on the left or paste any news headline to inspect
              predicted Real/Fake probabilities, word-level attribution, and linguistic signals.
            </p>
          </div>
        ) : (
          <>
            {/* Verdict Scorecard */}
            {(() => {
              const style = getVerdictStyle(result.verdict);
              const VerdictIcon = style.Icon;
              return (
                <div
                  className="rounded-2xl border p-5 shadow-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div
                      className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2"
                      style={{
                        backgroundColor: style.bg,
                        borderColor: style.border,
                        color: style.text,
                      }}
                    >
                      <VerdictIcon className="h-5 w-5" />
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                          Classification Verdict
                        </div>
                        <div className="text-base font-bold leading-tight">{style.label}</div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                    <span
                      className="rounded-full border px-2.5 py-1 text-[10px] font-semibold"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {result.engineMode === 'svm-ensemble'
                        ? 'SVM Ensemble (WELFake + IFND)'
                        : 'Mock mode'}
                    </span>
                    <div className="text-right">
                      <div className="font-mono-tech text-2xl font-bold tabular-nums">
                        {result.confidence}%
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Confidence · {result.latencyMs}ms
                      </div>
                    </div>
                    </div>
                  </div>

                  {/* Dual Probability Split Bar */}
                  <div className="mb-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                      <span style={{ color: 'var(--real-text)' }}>
                        Real News: <span className="font-mono-tech tabular-nums">{result.realProbability}%</span>
                      </span>
                      <span style={{ color: 'var(--fake-text)' }}>
                        Fake News: <span className="font-mono-tech tabular-nums">{result.fakeProbability}%</span>
                      </span>
                    </div>
                    <div
                      className="flex h-3 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div
                        className="h-full transition-all duration-500"
                        style={{
                          width: `${result.realProbability}%`,
                          backgroundColor: 'var(--real-bar)',
                        }}
                      />
                      <div
                        className="h-full transition-all duration-500"
                        style={{
                          width: `${result.fakeProbability}%`,
                          backgroundColor: 'var(--fake-bar)',
                        }}
                      />
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {result.summary}
                  </p>
                  {result.sourceTrustNote && (
                    <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {result.sourceTrustNote}
                    </p>
                  )}
                  {result.modelBreakdown && (
                    <p className="mt-2 font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Model scores — WELFake: {result.modelBreakdown.WELFake?.toFixed(2) ?? '—'} · IFND:{' '}
                      {result.modelBreakdown.IFND?.toFixed(2) ?? '—'}
                    </p>
                  )}

                  {displayedIncidentDate && (
                    <div
                      className="mt-3 flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Incident Date
                      </span>
                      <span className="font-mono-tech font-medium" style={{ color: 'var(--text-primary)' }}>
                        {displayedIncidentDate}
                      </span>
                    </div>
                  )}

                  {result.sourceUrl && (
                    <div
                      className="mt-3 flex items-center justify-between rounded-xl border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span className="font-mono-tech truncate" style={{ color: 'var(--text-muted)' }}>
                        {result.sourceUrl}
                      </span>
                      <ExternalLink className="ml-2 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    </div>
                  )}

                  {/* Quick Indian News Cross-Check & National Cyber Cell Actions */}
                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
                    <button
                      type="button"
                      disabled={isCrossChecking}
                      onClick={onCrossCheckIndianNews}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Newspaper className="h-3.5 w-3.5" />
                      <span>
                        {isCrossChecking ? 'Checking Indian Dailies...' : 'Cross-Check India News Servers'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onReportCyberCell}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: result.verdict === 'FAKE' ? 'var(--fake-bg)' : 'var(--bg-inset)',
                        borderColor: result.verdict === 'FAKE' ? 'var(--fake-border)' : 'var(--border-strong)',
                        color: result.verdict === 'FAKE' ? 'var(--fake-text)' : 'var(--text-primary)',
                      }}
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Report to National Cyber Cell</span>
                    </button>

                    <a
                      href="tel:1930"
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--fake-text)',
                      }}
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>Call 1930</span>
                    </a>
                  </div>
                </div>
              );
            })()}

            {/* Prominent Indian Fake News Cyber Cell Guidance & Direct Call */}
            {showIndianCyberCrimeNotice && (
              <aside
                className="w-full min-w-0 rounded-2xl border p-5 shadow-xs"
                style={{
                  backgroundColor: 'var(--fake-bg)',
                  borderColor: 'var(--fake-border)',
                }}
                aria-labelledby="indian-cyber-crime-title"
              >
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--fake-text)' }} />
                    <div>
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <h3 id="indian-cyber-crime-title" className="text-sm font-bold" style={{ color: 'var(--fake-text)' }}>
                          Indian Fake News Detected — National Cyber Cell Guidance
                        </h3>
                        {indianContextCheck.reasons.length > 0 && (
                          <span
                            className="font-mono-tech rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--fake-border)',
                              color: 'var(--fake-text)',
                            }}
                          >
                            {indianContextCheck.reasons[0]}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        This claim matches Indian misinformation/cyber-scam context. Do not forward it—preserve screenshots and report immediately to India&apos;s National Cyber Crime Helpline or Cyber Cell portal.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Direct Call & Portal Action Row */}
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <a
                    href="tel:1930"
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition-opacity hover:opacity-95"
                    style={{
                      backgroundColor: 'var(--fake-bar)',
                      color: '#ffffff',
                    }}
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>Direct Call: National Cyber No. 1930</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyHelpline}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--fake-border)',
                      color: 'var(--fake-text)',
                    }}
                  >
                    {copiedHelpline ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                    <span>{copiedHelpline ? 'Copied 1930' : 'Copy 1930'}</span>
                  </button>

                  <a
                    href="https://cybercrime.gov.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--fake-border)',
                      color: 'var(--fake-text)',
                    }}
                  >
                    <span>cybercrime.gov.in</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={onReportCyberCell}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-ink)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    <FileWarning className="h-3.5 w-3.5" />
                    <span>Open Full Cyber Cell Dossier</span>
                  </button>
                </div>

                {/* Step-by-Step Reporting Guidance */}
                <div
                  className="rounded-xl border p-3.5"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--fake-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => setShowCyberSteps((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--fake-text)' }}
                    aria-expanded={showCyberSteps}
                  >
                    <span>Step-by-Step Cyber Cell Reporting Process (India)</span>
                    {showCyberSteps ? (
                      <ChevronUp className="h-4 w-4 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0" />
                    )}
                  </button>
                  {showCyberSteps && (
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      <li>
                        <strong>Preserve evidence:</strong> Capture uncropped screenshots of the headline, WhatsApp/social handle, URL, and timestamp without forwarding.
                      </li>
                      <li>
                        <strong>Dial 1930 (24×7 Toll-Free):</strong> Call{' '}
                        <a href="tel:1930" className="font-bold underline" style={{ color: 'var(--fake-text)' }}>1930</a>{' '}
                        immediately if the fake news includes UPI/bank/Aadhaar scam links or financial fraud (dial <a href="tel:112" className="font-bold underline" style={{ color: 'var(--fake-text)' }}>112</a> for physical emergency).
                      </li>
                      <li>
                        <strong>File online at cybercrime.gov.in:</strong> Open{' '}
                        <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="font-medium underline" style={{ color: 'var(--fake-text)' }}>cybercrime.gov.in</a>, select <em>Report Other Cyber Crime</em>, verify via mobile OTP, and select your State/UT Cyber Cell.
                      </li>
                      <li>
                        <strong>Attach AI Forensic Dossier:</strong> Click <em>Open Full Cyber Cell Dossier</em> above to copy/download the pre-filled complaint text and upload your screenshots.
                      </li>
                      <li>
                        <strong>Track &amp; Fact-Check:</strong> Save your Acknowledgement Number (<a href="https://cybercrime.gov.in/Webform/chkackstatus.aspx" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: 'var(--fake-text)' }}>Track Status</a>), and report fake Govt. of India notices to <a href="https://factcheck.pib.gov.in/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: 'var(--fake-text)' }}>PIB Fact Check</a>.
                      </li>
                    </ol>
                  )}
                </div>
              </aside>
            )}

            {/* Indian Newspaper Server Cross-Check Results */}
            {(crossCheckStatus || crossCheckMatches.length > 0) && (
              <div
                className="rounded-2xl border p-4 shadow-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    India Bengali &amp; English Newspaper Corroboration
                  </h3>
                  {crossCheckStatus && (
                    <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {crossCheckStatus}
                    </span>
                  )}
                </div>

                {crossCheckMatches.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    No matching headline found in the checked Indian Bengali/English newspaper feeds.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {crossCheckMatches.map((m, idx) => (
                      <li
                        key={idx}
                        className="flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-inset)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div className="min-w-0">
                          <div className="mb-0.5 flex items-center gap-2">
                            <span className="font-bold">{m.publisher}</span>
                            {typeof m.similarity === 'number' && (
                              <span
                                className="font-mono-tech rounded px-1.5 py-0.2 text-[10px] font-semibold"
                                style={{ backgroundColor: 'var(--real-bg)', color: 'var(--real-text)' }}
                              >
                                {m.similarity}% match
                              </span>
                            )}
                          </div>
                          <p className="font-serif-editorial line-clamp-2 text-sm">{m.title}</p>
                        </div>
                        <a
                          href={m.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 p-1"
                          style={{ color: 'var(--accent-ink)' }}
                          title="Open source article"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Headline Token Attribution */}
            <div
              className="rounded-2xl border p-5 shadow-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Headline Token Attribution
                </h3>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1" style={{ color: 'var(--real-text)' }}>
                    <span className="h-2 w-2 rounded-xs" style={{ backgroundColor: 'var(--real-bar)' }} />
                    Factual cue
                  </span>
                  <span className="flex items-center gap-1" style={{ color: 'var(--fake-text)' }}>
                    <span className="h-2 w-2 rounded-xs" style={{ backgroundColor: 'var(--fake-bar)' }} />
                    Risk / Clickbait
                  </span>
                </div>
              </div>

              <div
                className="font-serif-editorial rounded-xl border p-3.5 text-lg leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {result.headlineTokens.map((tok, idx) => {
                  if (/^\s+$/.test(tok.text)) return <span key={idx}>{tok.text}</span>;
                  const isReal = tok.weight > 0.05;
                  const isFake = tok.weight < -0.05;
                  return (
                    <span
                      key={idx}
                      title={
                        tok.reason
                          ? `${tok.reason} (weight: ${tok.weight > 0 ? '+' : ''}${tok.weight})`
                          : undefined
                      }
                      className={isReal || isFake ? 'rounded px-1 py-0.5 font-medium' : ''}
                      style={
                        isReal
                          ? {
                              backgroundColor: 'var(--real-bg)',
                              color: 'var(--real-text)',
                              borderBottom: '2px solid var(--real-bar)',
                            }
                          : isFake
                            ? {
                                backgroundColor: 'var(--fake-bg)',
                                color: 'var(--fake-text)',
                                borderBottom: '2px solid var(--fake-bar)',
                              }
                            : undefined
                      }
                    >
                      {tok.text}
                    </span>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {result.engineMode === 'svm-ensemble'
                  ? 'Token highlights are local heuristic cues, not features from the SVM models.'
                  : 'Hover highlighted tokens to inspect the mock heuristic cues.'}
              </p>
            </div>

            {/* Key Signals & Linguistic Metrics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Key Signals */}
              <div
                className="rounded-2xl border p-4 shadow-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <h3
                  className="mb-3 text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Detected Signals
                </h3>
                <ul className="space-y-2">
                  {result.keySignals.map((sig, i) => (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span style={{ color: 'var(--text-primary)' }}>{sig.label}</span>
                      <span
                        className="font-mono-tech inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor:
                            sig.direction === 'real'
                              ? 'var(--real-bg)'
                              : sig.direction === 'fake'
                                ? 'var(--fake-bg)'
                                : 'var(--bg-subtle)',
                          color:
                            sig.direction === 'real'
                              ? 'var(--real-text)'
                              : sig.direction === 'fake'
                                ? 'var(--fake-text)'
                                : 'var(--text-secondary)',
                        }}
                      >
                        {sig.direction === 'real' && <ArrowUp className="h-3 w-3" />}
                        {sig.direction === 'fake' && <ArrowDown className="h-3 w-3" />}
                        {sig.impact}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Linguistic Telemetry */}
              <div
                className="rounded-2xl border p-4 shadow-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <h3
                  className="mb-3 text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Linguistic Telemetry
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Sensationalism
                    </div>
                    <div className="font-mono-tech text-lg font-bold tabular-nums">
                      {result.metrics.sensationalismScore}/100
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Attribution Rate
                    </div>
                    <div className="font-mono-tech text-lg font-bold tabular-nums">
                      {result.metrics.attributionDensity}%
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      ALL-CAPS Ratio
                    </div>
                    <div className="font-mono-tech text-lg font-bold tabular-nums">
                      {result.metrics.capsRatio}%
                    </div>
                  </div>
                  <div
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'var(--bg-inset)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Clickbait Triggers
                    </div>
                    <div className="font-mono-tech text-lg font-bold tabular-nums">
                      {result.metrics.clickbaitTriggers}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Body Sentence Breakdown and live references */}
            <div
              className="w-full min-w-0 rounded-2xl border p-5 shadow-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <button
                type="button"
                onClick={() => setShowEvidencePanel((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
                aria-expanded={showEvidencePanel}
              >
                <span>Evidence &amp; Live Reference Summary</span>
                {showEvidencePanel ? (
                  <ChevronUp className="h-4 w-4 shrink-0" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0" />
                )}
              </button>
              {showEvidencePanel && (
                <div className="mt-3">
              {!headline.trim() && result.headline && (
                <p className="mb-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <span className="font-semibold">Headline checked:</span> {result.headline}
                </p>
              )}
              {body.trim() ? (
                result.bodyHighlights.length > 0 ? (
                <div className="space-y-2">
                  {result.bodyHighlights.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border-l-4 px-3.5 py-2.5 text-sm leading-relaxed"
                      style={{
                        backgroundColor: 'var(--bg-inset)',
                        borderColor:
                          item.signal === 'real'
                            ? 'var(--real-bar)'
                            : item.signal === 'fake'
                              ? 'var(--fake-bar)'
                              : 'var(--border-strong)',
                      }}
                    >
                      <p style={{ color: 'var(--text-primary)' }}>{item.sentence}</p>
                      {item.note && (
                        <div
                          className="font-mono-tech mt-1 inline-flex items-center gap-1 text-[11px]"
                          style={{
                            color:
                              item.signal === 'real'
                                ? 'var(--real-text)'
                                : item.signal === 'fake'
                                  ? 'var(--fake-text)'
                                  : 'var(--text-muted)',
                          }}
                        >
                          {item.signal === 'real' && <ArrowUp className="h-3 w-3" />}
                          {item.signal === 'fake' && <ArrowDown className="h-3 w-3" />}
                          {item.note} ({item.score > 0 ? '+' : ''}
                          {item.score})
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                ) : (
                  <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    No body sentence evidence is available for this article.
                  </p>
                )
              ) : isVerifiedLiveResult ? (
                <>
                  <div
                    className="mb-4 rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--real-bg)',
                      borderColor: 'var(--real-border)',
                    }}
                  >
                    <h4
                      className="mb-1 text-sm font-semibold"
                      style={{ color: 'var(--real-text)' }}
                    >
                      Real News Summary
                    </h4>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                      {result.newsSummary || result.summary}
                    </p>
                  </div>

                  {canShowVerifiedSources ? (
                    <div>
                      <h4
                        className="mb-2 text-sm font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        Reference Sources
                      </h4>
                      <ul className="space-y-2">
                        {matchedArticles.map((article, idx) => (
                          <li
                            key={`${article.publisher}-${article.link}-${idx}`}
                            className="rounded-xl border p-3"
                            style={{
                              backgroundColor: 'var(--bg-inset)',
                              borderColor: 'var(--border-hairline)',
                            }}
                          >
                            <p
                              className="mb-1 text-xs font-semibold"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {article.publisher || 'News outlet'}
                            </p>
                            <a
                              href={article.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-words text-sm font-medium underline"
                              style={{ color: 'var(--real-text)' }}
                            >
                              {article.title}
                            </a>
                            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                              {article.published || 'Publication date unavailable'}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      No matching live reference articles were found for this claim yet.
                    </p>
                  )}
                </>
              ) : result !== null ? (
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  No body sentences were provided, and no verified live-outlet corroboration was found yet.
                </p>
              ) : null}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
