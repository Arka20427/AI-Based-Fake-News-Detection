export type ModelId = 'distilbert' | 'bilstm' | 'tfidf-logreg' | 'passive-aggressive';

export type VerdictLabel = 'REAL' | 'FAKE' | 'UNCERTAIN';

export interface TokenAttribution {
  text: string;
  weight: number;
  reason?: string;
}

export interface BodyHighlight {
  sentence: string;
  signal: 'real' | 'fake' | 'neutral';
  score: number;
  note?: string;
}

export interface LinguisticMetrics {
  sensationalismScore: number;
  capsRatio: number;
  exclamationDensity: number;
  attributionDensity: number;
  clickbaitTriggers: number;
  wordCount: number;
  avgWordLength: number;
}

export interface KeySignal {
  label: string;
  direction: 'real' | 'fake' | 'neutral';
  impact: string;
}

export interface MatchedArticle {
  title: string;
  publisher: string;
  language?: 'en' | 'bn';
  link: string;
  published: string;
  similarity?: number;
}

export interface IndianNewsSource {
  id: string;
  name: string;
  nativeName?: string;
  language: 'en' | 'bn';
  domain: string;
  rssUrl: string;
  category: string;
  headquarters: string;
  trustTier: 'National Wire' | 'Legacy Broadsheet' | 'Regional Daily' | 'Broadcast Digital';
}

export interface IndianNewsArticle {
  id: string;
  sourceId: string;
  publisher: string;
  nativePublisher?: string;
  language: 'en' | 'bn';
  title: string;
  summary: string;
  link: string;
  published: string;
  origin: 'live-rss' | 'cached-fallback';
}

export interface PredictionResult {
  id: string;
  timestamp: string;
  headline: string;
  body: string;
  sourceUrl?: string;
  modelId: ModelId;
  modelName: string;
  verdict: VerdictLabel;
  realProbability: number;
  fakeProbability: number;
  confidence: number;
  latencyMs: number;
  engineMode: 'local-nlp' | 'remote-api' | 'mock' | 'svm-ensemble';
  summary: string;
  newsSummary?: string;
  matchedArticles?: MatchedArticle[];
  checkedSources?: number;
  indianContext?: boolean;
  sourceTrustNote?: string;
  modelBreakdown?: Record<string, number>;
  incidentDate?: string;
  headlineTokens: TokenAttribution[];
  bodyHighlights: BodyHighlight[];
  metrics: LinguisticMetrics;
  keySignals: KeySignal[];
}

export interface ApiConfig {
  useRemoteApi: boolean;
  endpointUrl: string;
  timeoutMs: number;
}

export interface SampleArticle {
  id: string;
  tag: string;
  expectedLabel: 'REAL' | 'FAKE';
  corpusOrigin: string;
  headline: string;
  sourceUrl: string;
  body: string;
}

export interface ModelBenchmark {
  id: ModelId;
  name: string;
  architecture: string;
  welfakeAccuracy: number;
  fakenewsnetAccuracy: number;
  f1Score: number;
  rocAuc: number;
  avgLatencyMs: number;
  precisionReal: number;
  recallReal: number;
  precisionFake: number;
  recallFake: number;
  description: string;
  confusionMatrix: {
    tn: number;
    fp: number;
    fn: number;
    tp: number;
  };
}
