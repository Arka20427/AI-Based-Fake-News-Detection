import React, { useState } from 'react';
import {
  ArrowUpRight,
  Download,
  ListChecks,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { PredictionResult, VerdictLabel } from '../types/detector';

interface BatchHistoryViewProps {
  history: PredictionResult[];
  onRunBatch: (headlines: string[]) => Promise<void>;
  onInspectResult: (item: PredictionResult) => void;
  onClearHistory: () => void;
}

const DEFAULT_BATCH_INPUT = `WASHINGTON (Reuters) - Federal Reserve officials signaled steady interest rates following quarterly inflation data.
SHOCKING! SECRET BILLIONAIRE PLOT EXPOSED — SHARE BEFORE THEY DELETE THIS RIGHT NOW!!
Researchers publish peer-reviewed climate ocean temperature dataset in Nature journal.
MIRACLE CURE BANNED BY DOCTORS: This kitchen spice destroys all toxins overnight!!`;

export const BatchHistoryView: React.FC<BatchHistoryViewProps> = ({
  history,
  onRunBatch,
  onInspectResult,
  onClearHistory,
}) => {
  const [batchText, setBatchText] = useState(DEFAULT_BATCH_INPUT);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [filterVerdict, setFilterVerdict] = useState<'ALL' | VerdictLabel>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const handleBatchSubmit = async () => {
    const lines = batchText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    setIsRunningBatch(true);
    try {
      await onRunBatch(lines);
    } finally {
      setIsRunningBatch(false);
    }
  };

  const filteredHistory = history.filter((item) => {
    const matchesVerdict = filterVerdict === 'ALL' || item.verdict === filterVerdict;
    const matchesQuery =
      !searchQuery.trim() ||
      item.headline.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.modelName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesVerdict && matchesQuery;
  });

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `satyapakh-predictions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Batch Headline Triage */}
      <section
        className="rounded-2xl border p-5 shadow-xs lg:col-span-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-3 flex items-center gap-2">
          <ListChecks className="h-5 w-5" style={{ color: 'var(--accent-ink)' }} />
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold">Batch Headline Triage</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Enter one headline per line to classify multiple claims in parallel.
            </p>
          </div>
        </div>

        <textarea
          rows={9}
          value={batchText}
          onChange={(e) => setBatchText(e.target.value)}
          placeholder="Paste one headline per line..."
          className="font-mono-tech mb-4 w-full resize-y rounded-xl border p-3 text-xs leading-relaxed outline-none"
          style={{
            backgroundColor: 'var(--bg-inset)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        />

        <button
          type="button"
          disabled={isRunningBatch || !batchText.trim()}
          onClick={handleBatchSubmit}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-50"
          style={{
            backgroundColor: 'var(--accent-ink)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Play className="h-4 w-4" />
          <span>{isRunningBatch ? 'Classifying Batch...' : 'Run Batch Classification'}</span>
        </button>
      </section>

      {/* Prediction History Log */}
      <section
        className="rounded-2xl border p-5 shadow-xs lg:col-span-7"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold">Inspection History</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {history.length} classification record(s) saved locally in your browser
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleExportJson}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              disabled={history.length === 0}
              onClick={onClearHistory}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--fake-text)',
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter headlines or models..."
              className="w-full rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-inset)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex gap-1">
            {(['ALL', 'REAL', 'FAKE', 'UNCERTAIN'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterVerdict(status)}
                className="cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors"
                style={{
                  backgroundColor:
                    filterVerdict === status ? 'var(--accent-ink)' : 'var(--bg-inset)',
                  borderColor:
                    filterVerdict === status ? 'var(--accent-ink)' : 'var(--border-hairline)',
                  color: filterVerdict === status ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* History List */}
        {filteredHistory.length === 0 ? (
          <div
            className="rounded-xl border border-dashed py-12 text-center text-xs"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-muted)',
            }}
          >
            No matching classification records yet. Analyze an article or run a batch above.
          </div>
        ) : (
          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {filteredHistory.map((item) => {
              const badgeColors =
                item.verdict === 'REAL'
                  ? { bg: 'var(--real-bg)', text: 'var(--real-text)' }
                  : item.verdict === 'FAKE'
                    ? { bg: 'var(--fake-bg)', text: 'var(--fake-text)' }
                    : { bg: 'var(--uncertain-bg)', text: 'var(--uncertain-text)' };

              return (
                <div
                  key={item.id}
                  onClick={() => onInspectResult(item)}
                  className="group flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition-all hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--bg-inset)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span
                        className="font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: badgeColors.bg, color: badgeColors.text }}
                      >
                        {item.verdict} · {item.confidence}%
                      </span>
                      <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.modelName}
                      </span>
                      <span className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        · {new Date(item.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="font-serif-editorial line-clamp-2 text-sm font-medium">
                      {item.headline}
                    </p>
                  </div>
                  <ArrowUpRight
                    className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
