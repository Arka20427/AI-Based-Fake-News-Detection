import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Database, Layers, Split } from 'lucide-react';
import { DATASET_STATS, MODEL_BENCHMARKS } from '../data/corpusData';
import { ModelId } from '../types/detector';

interface CorpusModelsViewProps {
  selectedModel: ModelId;
  onSelectModel: (model: ModelId) => void;
}

export const CorpusModelsView: React.FC<CorpusModelsViewProps> = ({
  selectedModel,
  onSelectModel,
}) => {
  const [inspectedModel, setInspectedModel] = useState<ModelId>(selectedModel);
  const current =
    MODEL_BENCHMARKS.find((m) => m.id === inspectedModel) ?? MODEL_BENCHMARKS[0];

  const totalInternalTest =
    current.confusionMatrix.tn +
    current.confusionMatrix.fp +
    current.confusionMatrix.fn +
    current.confusionMatrix.tp;

  return (
    <div className="space-y-6">
      {/* Dataset Pipeline Summary */}
      <section
        className="rounded-2xl border p-6 shadow-xs"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-editorial text-2xl font-semibold">
              Training & Evaluation Pipeline
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Grounded in <code className="font-mono-tech">01_dataset_collection.ipynb</code> — WELFake internal split + FakeNewsNet cross-domain benchmark
            </p>
          </div>
          <span
            className="font-mono-tech rounded-full border px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            Stratified 80 / 20 Split · seed=42
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: 'var(--bg-inset)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Database className="h-3.5 w-3.5" />
              Raw WELFake Corpus
            </div>
            <div className="font-mono-tech text-2xl font-bold tabular-nums">
              {DATASET_STATS.welfake.rawRows.toLocaleString()}
            </div>
            <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Real: {DATASET_STATS.welfake.realCount.toLocaleString()} · Fake: {DATASET_STATS.welfake.fakeCount.toLocaleString()}
            </div>
          </div>

          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: 'var(--bg-inset)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Layers className="h-3.5 w-3.5" />
              Cleaned Unique Titles
            </div>
            <div className="font-mono-tech text-2xl font-bold tabular-nums">
              {DATASET_STATS.welfake.cleanedRecords.toLocaleString()}
            </div>
            <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Removed {DATASET_STATS.welfake.duplicateTitlesRemoved.toLocaleString()} duplicates & {DATASET_STATS.welfake.conflictingRemoved} conflicts
            </div>
          </div>

          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: 'var(--bg-inset)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Split className="h-3.5 w-3.5" />
              Train / Internal Test
            </div>
            <div className="font-mono-tech text-2xl font-bold tabular-nums">
              {DATASET_STATS.welfake.trainSamples.toLocaleString()} / {DATASET_STATS.welfake.internalTestSamples.toLocaleString()}
            </div>
            <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              80% Training · 20% Leakage-free Holdout
            </div>
          </div>

          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: 'var(--bg-inset)', borderColor: 'var(--border-hairline)' }}
          >
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              <BarChart3 className="h-3.5 w-3.5" />
              External Test (FakeNewsNet)
            </div>
            <div className="font-mono-tech text-2xl font-bold tabular-nums">
              {DATASET_STATS.fakenewsnet.externalTestSamples.toLocaleString()}
            </div>
            <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Out-of-distribution generalization suite
            </div>
          </div>
        </div>
      </section>

      {/* Model Comparison & Confusion Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="rounded-2xl border p-6 shadow-xs lg:col-span-7"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <h3 className="font-serif-editorial mb-1 text-xl font-semibold">
            Model Benchmark Comparison
          </h3>
          <p className="mb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
            Click a model row to inspect its confusion matrix or activate it in the Article Analyzer.
          </p>

          <div className="space-y-3">
            {MODEL_BENCHMARKS.map((model) => {
              const isInspected = model.id === inspectedModel;
              const isActive = model.id === selectedModel;
              return (
                <div
                  key={model.id}
                  onClick={() => setInspectedModel(model.id)}
                  className="cursor-pointer rounded-xl border p-4 transition-all"
                  style={{
                    backgroundColor: isInspected ? 'var(--bg-subtle)' : 'var(--bg-inset)',
                    borderColor: isInspected ? 'var(--accent-ink)' : 'var(--border-hairline)',
                  }}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{model.name}</span>
                        {isActive && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                            style={{
                              backgroundColor: 'var(--real-bg)',
                              color: 'var(--real-text)',
                            }}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Active
                          </span>
                        )}
                      </div>
                      <div className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {model.architecture}
                      </div>
                    </div>

                    {!isActive && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectModel(model.id);
                          setInspectedModel(model.id);
                        }}
                        className="cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        Use in Analyzer
                      </button>
                    )}
                  </div>

                  {/* Accuracy bars */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span style={{ color: 'var(--text-secondary)' }}>WELFake Internal</span>
                        <span className="font-mono-tech font-semibold tabular-nums">
                          {model.welfakeAccuracy}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--border-hairline)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${model.welfakeAccuracy}%`,
                            backgroundColor: 'var(--real-bar)',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span style={{ color: 'var(--text-secondary)' }}>FakeNewsNet External</span>
                        <span className="font-mono-tech font-semibold tabular-nums">
                          {model.fakenewsnetAccuracy}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--border-hairline)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${model.fakenewsnetAccuracy}%`,
                            backgroundColor: 'var(--accent-ink)',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="font-mono-tech mt-2.5 flex flex-wrap gap-4 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    <span>F1: {model.f1Score.toFixed(3)}</span>
                    <span>ROC-AUC: {model.rocAuc.toFixed(3)}</span>
                    <span>Latency: ~{model.avgLatencyMs}ms</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Confusion Matrix & Classification Report */}
        <section
          className="rounded-2xl border p-6 shadow-xs lg:col-span-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <h3 className="font-serif-editorial mb-1 text-xl font-semibold">
            {current.name}
          </h3>
          <p className="mb-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {current.description}
          </p>

          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span style={{ color: 'var(--text-muted)' }}>
              Internal Holdout Confusion Matrix (n = {totalInternalTest.toLocaleString()})
            </span>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-2.5">
            <div
              className="rounded-xl border p-3.5 text-center"
              style={{ backgroundColor: 'var(--real-bg)', borderColor: 'var(--real-border)' }}
            >
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--real-text)' }}>
                True Real (TN)
              </div>
              <div className="font-mono-tech mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--real-text)' }}>
                {current.confusionMatrix.tn.toLocaleString()}
              </div>
              <div className="font-mono-tech text-[11px] opacity-80" style={{ color: 'var(--real-text)' }}>
                Correctly verified
              </div>
            </div>

            <div
              className="rounded-xl border p-3.5 text-center"
              style={{ backgroundColor: 'var(--uncertain-bg)', borderColor: 'var(--uncertain-border)' }}
            >
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--uncertain-text)' }}>
                False Fake (FP)
              </div>
              <div className="font-mono-tech mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--uncertain-text)' }}>
                {current.confusionMatrix.fp.toLocaleString()}
              </div>
              <div className="font-mono-tech text-[11px] opacity-80" style={{ color: 'var(--uncertain-text)' }}>
                Real flagged as Fake
              </div>
            </div>

            <div
              className="rounded-xl border p-3.5 text-center"
              style={{ backgroundColor: 'var(--uncertain-bg)', borderColor: 'var(--uncertain-border)' }}
            >
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--uncertain-text)' }}>
                False Real (FN)
              </div>
              <div className="font-mono-tech mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--uncertain-text)' }}>
                {current.confusionMatrix.fn.toLocaleString()}
              </div>
              <div className="font-mono-tech text-[11px] opacity-80" style={{ color: 'var(--uncertain-text)' }}>
                Fake missed
              </div>
            </div>

            <div
              className="rounded-xl border p-3.5 text-center"
              style={{ backgroundColor: 'var(--fake-bg)', borderColor: 'var(--fake-border)' }}
            >
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--fake-text)' }}>
                True Fake (TP)
              </div>
              <div className="font-mono-tech mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--fake-text)' }}>
                {current.confusionMatrix.tp.toLocaleString()}
              </div>
              <div className="font-mono-tech text-[11px] opacity-80" style={{ color: 'var(--fake-text)' }}>
                Fabrication caught
              </div>
            </div>
          </div>

          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Per-Class Precision & Recall
          </h4>
          <div
            className="overflow-hidden rounded-xl border"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <table className="w-full text-left text-xs">
              <thead style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
                <tr>
                  <th className="px-3 py-2 font-semibold">Class</th>
                  <th className="px-3 py-2 font-semibold">Precision</th>
                  <th className="px-3 py-2 font-semibold">Recall</th>
                </tr>
              </thead>
              <tbody className="font-mono-tech divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                <tr style={{ backgroundColor: 'var(--bg-inset)' }}>
                  <td className="px-3 py-2 font-sans font-semibold" style={{ color: 'var(--real-text)' }}>
                    0 · Real News
                  </td>
                  <td className="px-3 py-2 tabular-nums">{(current.precisionReal * 100).toFixed(1)}%</td>
                  <td className="px-3 py-2 tabular-nums">{(current.recallReal * 100).toFixed(1)}%</td>
                </tr>
                <tr style={{ backgroundColor: 'var(--bg-inset)' }}>
                  <td className="px-3 py-2 font-sans font-semibold" style={{ color: 'var(--fake-text)' }}>
                    1 · Fake News
                  </td>
                  <td className="px-3 py-2 tabular-nums">{(current.precisionFake * 100).toFixed(1)}%</td>
                  <td className="px-3 py-2 tabular-nums">{(current.recallFake * 100).toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
