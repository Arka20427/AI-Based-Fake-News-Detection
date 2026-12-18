import {
  API_BASE_URL,
  DEFAULT_BACKEND_URL,
  normalizeBackendBaseUrl,
  resolveVerifyUrl,
} from '../config/apiConfig';
import { MODEL_BENCHMARKS } from '../data/corpusData';
import { FALLBACK_INDIAN_ARTICLES, INDIAN_NEWS_SOURCES } from '../data/indianNewspapers';
import {
  ApiConfig,
  BodyHighlight,
  IndianNewsArticle,
  LinguisticMetrics,
  MatchedArticle,
  ModelId,
  PredictionResult,
  TokenAttribution,
  VerdictLabel,
} from '../types/detector';
import { toIsoDateString } from '../utils/dateFormat';
import { detectIndianContext } from '../utils/indianContext';

export { API_BASE_URL, DEFAULT_BACKEND_URL };

const FAKE_LEXICON: Record<string, { weight: number; reason: string }> = {
  unbelievable: { weight: -0.34, reason: 'Sensationalist hyperbole' },
  shocking: { weight: -0.32, reason: 'Emotional clickbait trigger' },
  bombshell: { weight: -0.36, reason: 'Tabloid sensationalism' },
  exposed: { weight: -0.26, reason: 'Conspiratorial framing' },
  secret: { weight: -0.22, reason: 'Unverified covert claim' },
  miracle: { weight: -0.35, reason: 'Pseudoscientific / exaggerated claim' },
  cures: { weight: -0.29, reason: 'Unverified medical claim' },
  overnight: { weight: -0.21, reason: 'Implausible timeframe' },
  banned: { weight: -0.24, reason: 'Suppression trope' },
  suppressed: { weight: -0.28, reason: 'Conspiracy narrative marker' },
  mainstream: { weight: -0.2, reason: 'Polarizing media framing' },
  furious: { weight: -0.22, reason: 'Outrage amplification' },
  outraged: { weight: -0.23, reason: 'Emotional outrage cue' },
  destroyed: { weight: -0.21, reason: 'Hyperbolic verb' },
  hoax: { weight: -0.27, reason: 'Partisan dismissal term' },
  coverup: { weight: -0.3, reason: 'Cover-up framing' },
  'cover-up': { weight: -0.3, reason: 'Cover-up framing' },
  leaked: { weight: -0.15, reason: 'Unverified leak framing' },
  speechless: { weight: -0.25, reason: 'Clickbait reaction phrase' },
  pharma: { weight: -0.22, reason: 'Common conspiracy trope' },
  delete: { weight: -0.24, reason: 'Urgency / censorship bait' },
  share: { weight: -0.18, reason: 'Viral call-to-action' },
  truth: { weight: -0.14, reason: 'Rhetorical truth claim' },
  rigged: { weight: -0.28, reason: 'Unverified integrity claim' },
  explosive: { weight: -0.24, reason: 'Sensational modifier' },
  breaking: { weight: -0.12, reason: 'Urgency prefix' },
  scandal: { weight: -0.16, reason: 'Sensational framing' },
  corrupt: { weight: -0.19, reason: 'Loaded partisan adjective' },
  traitor: { weight: -0.29, reason: 'Inflammatory label' },
  insane: { weight: -0.24, reason: 'Colloquial hyperbole' },
  terrifying: { weight: -0.2, reason: 'Fear-inducing modifier' },
  allegedly: { weight: -0.09, reason: 'Unconfirmed hedge' },
  forward: { weight: -0.26, reason: 'Viral chain-forward trigger' },
  whatsapp: { weight: -0.22, reason: 'Unverified messaging forward' },
  free: { weight: -0.18, reason: 'Promotional scam lure' },
  lottery: { weight: -0.35, reason: 'Financial scam marker' },
  microchips: { weight: -0.36, reason: 'Conspiracy rumor term' },
  midnight: { weight: -0.2, reason: 'Artificial urgency deadline' },
  // Bengali sensationalist / clickbait markers
  'বিস্ফোরক': { weight: -0.36, reason: 'Bengali sensational trigger (Explosive)' },
  'গোপন': { weight: -0.28, reason: 'Covert / unverified framing (Secret)' },
  'অবিশ্বাস্য': { weight: -0.36, reason: 'Sensationalist hyperbole (Unbelievable)' },
  'চমকপ্রদ': { weight: -0.32, reason: 'Clickbait phrasing (Shocking)' },
  'ফাঁস': { weight: -0.28, reason: 'Unverified leak framing' },
  'ভুয়ো': { weight: -0.22, reason: 'Rumor / hoax framing' },
  'রাতারাতি': { weight: -0.3, reason: 'Implausible timeframe (Overnight)' },
  'শেয়ার': { weight: -0.28, reason: 'Viral forward call-to-action (Share)' },
  'গুজব': { weight: -0.24, reason: 'Rumor indicator' },
  'বিনামূল্যে': { weight: -0.3, reason: 'Unverified freebie lure' },
  'ফ্রি': { weight: -0.24, reason: 'Promotional clickbait lure' },
  'হোয়াটসঅ্যাপ': { weight: -0.2, reason: 'Unverified forward channel' },
};

const REAL_LEXICON: Record<string, { weight: number; reason: string }> = {
  reuters: { weight: 0.34, reason: 'Recognized wire attribution' },
  ap: { weight: 0.32, reason: 'Associated Press wire dateline' },
  pti: { weight: 0.32, reason: 'Press Trust of India wire attribution' },
  ani: { weight: 0.24, reason: 'Indian wire attribution' },
  associated: { weight: 0.2, reason: 'Wire service attribution' },
  according: { weight: 0.24, reason: 'Explicit source attribution' },
  confirmed: { weight: 0.22, reason: 'Verification verb' },
  committee: { weight: 0.19, reason: 'Institutional reporting' },
  officials: { weight: 0.17, reason: 'Named institutional role' },
  spokesperson: { weight: 0.25, reason: 'Direct official attribution' },
  spokespersons: { weight: 0.25, reason: 'Direct official attribution' },
  statement: { weight: 0.18, reason: 'Documented record reference' },
  report: { weight: 0.14, reason: 'Journalistic reporting noun' },
  reported: { weight: 0.18, reason: 'Attributed reporting verb' },
  data: { weight: 0.15, reason: 'Empirical reference' },
  percent: { weight: 0.2, reason: 'Quantitative precision' },
  published: { weight: 0.17, reason: 'Verifiable publication cue' },
  ministry: { weight: 0.16, reason: 'Official body reference' },
  department: { weight: 0.16, reason: 'Institutional noun' },
  parliament: { weight: 0.17, reason: 'Legislative institution' },
  parliamentary: { weight: 0.17, reason: 'Legislative institution' },
  senate: { weight: 0.17, reason: 'Legislative body' },
  federal: { weight: 0.14, reason: 'Formal policy terminology' },
  quarterly: { weight: 0.18, reason: 'Structured reporting cadence' },
  inflation: { weight: 0.14, reason: 'Macroeconomic reporting term' },
  testify: { weight: 0.16, reason: 'Formal proceeding term' },
  cybersecurity: { weight: 0.15, reason: 'Domain-specific policy noun' },
  budget: { weight: 0.14, reason: 'Fiscal reporting term' },
  cited: { weight: 0.2, reason: 'Source citation marker' },
  citing: { weight: 0.2, reason: 'Source citation marker' },
  researchers: { weight: 0.18, reason: 'Academic attribution' },
  study: { weight: 0.12, reason: 'Empirical reference' },
  scheduled: { weight: 0.15, reason: 'Neutral factual verb' },
  unchanged: { weight: 0.16, reason: 'Measured reporting term' },
  moderating: { weight: 0.18, reason: 'Nuanced analytical framing' },
  isro: { weight: 0.28, reason: 'Official scientific agency' },
  rbi: { weight: 0.28, reason: 'Central bank institutional reference' },
  guidelines: { weight: 0.2, reason: 'Official regulatory terminology' },
  directed: { weight: 0.18, reason: 'Institutional directive verb' },
  telemetry: { weight: 0.22, reason: 'Technical agency reporting term' },
  // Bengali institutional / journalistic attribution cues
  'জানিয়েছে': { weight: 0.3, reason: 'Bengali attribution verb (Stated/Informed)' },
  'জানানো': { weight: 0.24, reason: 'Bengali official statement cue' },
  'সরকারি': { weight: 0.22, reason: 'Official government reference' },
  'প্রশাসনের': { weight: 0.24, reason: 'Administrative attribution' },
  'নির্দেশিকা': { weight: 0.24, reason: 'Official directive/guideline' },
  'দফতর': { weight: 0.22, reason: 'Institutional department reference' },
  'দফতরের': { weight: 0.22, reason: 'Institutional department reference' },
  'পূর্বাভাস': { weight: 0.22, reason: 'Official forecast cue' },
  'কর্তৃপক্ষ': { weight: 0.26, reason: 'Authority attribution' },
  'রিপোর্ট': { weight: 0.2, reason: 'Journalistic report reference' },
  'বৈঠক': { weight: 0.2, reason: 'Official meeting cue' },
  'নবান্নের': { weight: 0.24, reason: 'State secretariat attribution' },
  'সূত্রে': { weight: 0.24, reason: 'Official source attribution' },
  'ছাড়পত্র': { weight: 0.22, reason: 'Official clearance reference' },
  'প্রোটোকল': { weight: 0.2, reason: 'Official protocol reference' },
};

const TRUSTED_DOMAINS = [
  'reuters.com',
  'apnews.com',
  'bbc.com',
  'bbc.co.uk',
  'nytimes.com',
  'wsj.com',
  'nature.com',
  'npr.org',
  'pbs.org',
  'economist.com',
  'bloomberg.com',
  'pib.gov.in',
  ...INDIAN_NEWS_SOURCES.map((s) => s.domain),
];

const SUSPECT_DOMAIN_PATTERNS = [
  'truth',
  'patriot',
  'miracle',
  'insider',
  'exposed',
  'viral',
  'alerts',
  'freedomdaily',
  'naturalnews',
  '.xyz',
  '.click',
];

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function tokenizeWords(text: string): string[] {
  return text.match(/[\p{L}\p{N}\p{M}'-]+/gu) ?? [];
}

function cleanToken(token: string): string {
  return token.toLowerCase().replace(/^[^\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+$/gu, '');
}

export function extractLinguisticMetrics(headline: string, body: string): LinguisticMetrics {
  const combined = `${headline} ${body}`.trim();
  const words = tokenizeWords(combined);
  const wordCount = words.length;

  const latinWords = words.filter((w) => /[a-zA-Z]{2,}/.test(w));
  const allCapsWords = latinWords.filter(
    (w) =>
      w.length >= 3 &&
      w === w.toUpperCase() &&
      !['US', 'UK', 'EU', 'UN', 'AP', 'FBI', 'CIA', 'ECB', 'RBI', 'ISRO', 'NDTV', 'PTI'].includes(w)
  );
  const capsRatio = latinWords.length > 0 ? (allCapsWords.length / latinWords.length) * 100 : 0;

  const exclamationMatches = combined.match(/!+/g) ?? [];
  const questionBangMatches = combined.match(/\?!|!\?/g) ?? [];
  const exclamationDensity =
    wordCount > 0 ? ((exclamationMatches.length + questionBangMatches.length) / wordCount) * 100 : 0;

  const sentences = body
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const attributionPattern =
    /\b(according to|confirmed|said|reported|spokesperson|spokespersons|committee|reuters|ap|pti|officials|study|researchers|citing|directed|rbi|isro)\b|জানিয়েছে|জানানো|কর্তৃপক্ষ|দফতর|সূত্রে/iu;
  const attributedSentences = sentences.filter((s) => attributionPattern.test(s)).length;
  const attributionDensity =
    sentences.length > 0
      ? (attributedSentences / sentences.length) * 100
      : attributionPattern.test(headline)
        ? 50
        : 0;

  let clickbaitTriggers = 0;
  for (const w of words) {
    const c = cleanToken(w);
    if (FAKE_LEXICON[c]) clickbaitTriggers += 1;
  }
  if (
    /right now|before they delete|you won't believe|what happened next|do not want you to know|মুছে ফেলার আগে|শেয়ার করুন/iu.test(
      combined
    )
  ) {
    clickbaitTriggers += 2;
  }

  const avgWordLength =
    words.length > 0 ? words.reduce((acc, w) => acc + w.length, 0) / words.length : 0;

  const sensationalismRaw =
    capsRatio * 1.4 +
    exclamationDensity * 5.5 +
    clickbaitTriggers * 8.5 -
    attributionDensity * 0.25;
  const sensationalismScore = Math.max(4, Math.min(98, Math.round(sensationalismRaw)));

  return {
    sensationalismScore,
    capsRatio: Number(capsRatio.toFixed(1)),
    exclamationDensity: Number(exclamationDensity.toFixed(2)),
    attributionDensity: Number(attributionDensity.toFixed(1)),
    clickbaitTriggers,
    wordCount,
    avgWordLength: Number(avgWordLength.toFixed(1)),
  };
}

function analyzeHeadlineTokens(
  headline: string,
  modelMultiplier: number
): {
  tokens: TokenAttribution[];
  scoreDelta: number;
} {
  const rawTokens = headline.split(/(\s+)/);
  let scoreDelta = 0;

  const tokens: TokenAttribution[] = rawTokens.map((segment) => {
    if (/^\s+$/.test(segment)) {
      return { text: segment, weight: 0 };
    }

    const cleaned = cleanToken(segment);
    let weight = 0;
    const reasons: string[] = [];

    if (FAKE_LEXICON[cleaned]) {
      weight += FAKE_LEXICON[cleaned].weight;
      reasons.push(FAKE_LEXICON[cleaned].reason);
    }
    if (REAL_LEXICON[cleaned]) {
      weight += REAL_LEXICON[cleaned].weight;
      reasons.push(REAL_LEXICON[cleaned].reason);
    }

    const strippedAlpha = segment.replace(/[^A-Za-z]/g, '');
    if (
      strippedAlpha.length >= 4 &&
      strippedAlpha === strippedAlpha.toUpperCase() &&
      !['WASHINGTON', 'FRANKFURT', 'LONDON', 'ISRO', 'NDTV'].includes(strippedAlpha)
    ) {
      weight -= 0.22;
      reasons.push('ALL-CAPS emphasis');
    }

    if (/!{1,}/.test(segment)) {
      weight -= 0.16;
      reasons.push('Exclamation punctuation');
    }

    if (/^\$?\d+(\.\d+)?%?$/.test(cleaned) && weight === 0) {
      weight += 0.08;
      reasons.push('Specific quantitative figure');
    }

    const scaledWeight = Number((weight * modelMultiplier).toFixed(3));
    scoreDelta += scaledWeight;

    return {
      text: segment,
      weight: scaledWeight,
      reason: reasons.length > 0 ? reasons.join(' + ') : undefined,
    };
  });

  return { tokens, scoreDelta };
}

function analyzeBodySentences(
  body: string,
  modelMultiplier: number
): { bodyHighlights: BodyHighlight[]; bodyDelta: number } {
  const sentences = body
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let bodyDelta = 0;

  const bodyHighlights: BodyHighlight[] = sentences.map((sentence) => {
    const words = tokenizeWords(sentence);
    let sentenceScore = 0;
    const reasons: string[] = [];

    for (const w of words) {
      const c = cleanToken(w);
      if (FAKE_LEXICON[c]) {
        sentenceScore += FAKE_LEXICON[c].weight;
        if (!reasons.includes(FAKE_LEXICON[c].reason)) reasons.push(FAKE_LEXICON[c].reason);
      }
      if (REAL_LEXICON[c]) {
        sentenceScore += REAL_LEXICON[c].weight;
        if (!reasons.includes(REAL_LEXICON[c].reason)) reasons.push(REAL_LEXICON[c].reason);
      }
    }

    if (/!/.test(sentence)) {
      sentenceScore -= 0.22;
      reasons.push('Exclamatory punctuation');
    }
    if (/before they delete|do not want you to know|share this|মুছে ফেলার আগে/iu.test(sentence)) {
      sentenceScore -= 0.45;
      reasons.push('Urgency / viral conspiracy phrasing');
    }
    if (/\([A-Za-z]+\)\s*-|^[A-Z]{3,}\s*-\s*/.test(sentence)) {
      sentenceScore += 0.35;
      reasons.push('Standard wire-service dateline');
    }

    const scaled = Number((sentenceScore * modelMultiplier).toFixed(3));
    bodyDelta += scaled;

    const signal: BodyHighlight['signal'] =
      scaled >= 0.15 ? 'real' : scaled <= -0.15 ? 'fake' : 'neutral';

    return {
      sentence,
      signal,
      score: scaled,
      note: reasons.slice(0, 2).join(' · ') || undefined,
    };
  });

  return { bodyHighlights, bodyDelta };
}

export function runLocalInference(
  headline: string,
  body: string,
  sourceUrl: string,
  modelId: ModelId,
  incidentDate?: string
): PredictionResult {
  const start = performance.now();
  const benchmark = MODEL_BENCHMARKS.find((m) => m.id === modelId) ?? MODEL_BENCHMARKS[0];

  const modelMultiplier =
    modelId === 'distilbert'
      ? 1.18
      : modelId === 'bilstm'
        ? 1.08
        : modelId === 'tfidf-logreg'
          ? 0.96
          : 0.9;

  const metrics = extractLinguisticMetrics(headline, body);
  const { tokens: headlineTokens, scoreDelta: headlineDelta } = analyzeHeadlineTokens(
    headline,
    modelMultiplier
  );
  const { bodyHighlights, bodyDelta } = analyzeBodySentences(body, modelMultiplier);

  let domainDelta = 0;
  let domainNote: PredictionResult['keySignals'][number] | null = null;
  let sourceTrustNote: string | undefined;
  const trimmedUrl = sourceUrl.trim().toLowerCase();
  if (trimmedUrl) {
    const matchedIndianPaper = INDIAN_NEWS_SOURCES.find((s) =>
      trimmedUrl.includes(s.domain.split('/')[0])
    );
    if (matchedIndianPaper) {
      domainDelta = 1.65;
      sourceTrustNote = `Matched verified Indian publisher: ${matchedIndianPaper.name} (${matchedIndianPaper.trustTier})`;
      domainNote = {
        label: `Verified Indian newsroom (${matchedIndianPaper.name})`,
        direction: 'real',
        impact: '+High Trust',
      };
    } else if (TRUSTED_DOMAINS.some((d) => trimmedUrl.includes(d.split('/')[0]))) {
      domainDelta = 1.45;
      sourceTrustNote = 'Matched established national or international news wire domain.';
      domainNote = {
        label: 'Established journalistic domain match',
        direction: 'real',
        impact: '+High Trust',
      };
    } else if (SUSPECT_DOMAIN_PATTERNS.some((p) => trimmedUrl.includes(p))) {
      domainDelta = -1.65;
      sourceTrustNote = 'Flagged unverified clickbait / partisan domain pattern.';
      domainNote = {
        label: 'Clickbait / partisan domain pattern',
        direction: 'fake',
        impact: '+High Risk',
      };
    }
  }

  const structuralLogit =
    (metrics.attributionDensity > 25 ? 0.65 : -0.15) -
    (metrics.capsRatio > 15 ? 1.15 : 0) -
    (metrics.exclamationDensity > 1.2 ? 0.85 : 0);

  const combinedLogit =
    0.15 + headlineDelta * 2.15 + bodyDelta * 1.15 + domainDelta + structuralLogit;
  const rawRealProb = sigmoid(combinedLogit) * 100;
  const realProbability = Number(Math.max(1.5, Math.min(98.8, rawRealProb)).toFixed(1));
  const fakeProbability = Number((100 - realProbability).toFixed(1));

  let verdict: VerdictLabel = 'UNCERTAIN';
  if (realProbability >= 58) verdict = 'REAL';
  else if (fakeProbability >= 58) verdict = 'FAKE';

  const confidence = Number(Math.max(realProbability, fakeProbability).toFixed(1));
  const indianCheck = detectIndianContext([headline, body], [sourceUrl]);

  const keySignals: PredictionResult['keySignals'] = [];
  if (domainNote) keySignals.push(domainNote);
  if (metrics.attributionDensity >= 30) {
    keySignals.push({
      label: `Source attribution present (${metrics.attributionDensity}% of clauses)`,
      direction: 'real',
      impact: 'High factual cue',
    });
  } else if (metrics.wordCount >= 18) {
    keySignals.push({
      label: 'Low explicit source or institutional attribution',
      direction: 'fake',
      impact: 'Moderate risk',
    });
  }

  if (metrics.capsRatio >= 12 || metrics.exclamationDensity >= 1.5) {
    keySignals.push({
      label: `Elevated formatting intensity (${metrics.capsRatio}% ALL-CAPS)`,
      direction: 'fake',
      impact: 'Clickbait style',
    });
  }

  if (metrics.clickbaitTriggers > 0) {
    keySignals.push({
      label: `${metrics.clickbaitTriggers} sensationalist / hyperpartisan token(s) flagged`,
      direction: 'fake',
      impact: 'Lexical trigger',
    });
  }

  if (indianCheck.isIndian && verdict === 'FAKE') {
    keySignals.push({
      label: 'Indian-news context detected · Cyber Cell 1930 escalation ready',
      direction: 'fake',
      impact: 'India Cyber Alert',
    });
  }

  if (keySignals.length === 0) {
    keySignals.push({
      label: 'Neutral lexical profile without strong sensational markers',
      direction: 'neutral',
      impact: 'Balanced tone',
    });
  }

  const summary =
    verdict === 'REAL'
      ? `Classified as Likely Real News (${realProbability}% confidence). The text exhibits measured journalistic syntax, institutional attribution, and low sensationalism.`
      : verdict === 'FAKE'
        ? `Classified as Likely Fake News (${fakeProbability}% confidence). High clickbait/sensationalist lexical density, emotional urgency, or weak source attribution detected.`
        : `Borderline confidence (${confidence}%). The input contains mixed or sparse linguistic cues; provide full article body or verify primary sources.`;

  const elapsed = Math.max(
    benchmark.avgLatencyMs,
    Math.round(performance.now() - start + benchmark.avgLatencyMs)
  );

  return {
    id: `pred-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    headline: headline.trim() || (sourceUrl.trim() ? `Source check: ${sourceUrl.trim()}` : ''),
    body: body.trim(),
    sourceUrl: sourceUrl.trim() || undefined,
    modelId,
    modelName: benchmark.name,
    verdict,
    realProbability,
    fakeProbability,
    confidence,
    latencyMs: elapsed,
    engineMode: 'local-nlp',
    summary,
    indianContext: indianCheck.isIndian,
    sourceTrustNote,
    incidentDate: toIsoDateString(incidentDate) || undefined,
    headlineTokens,
    bodyHighlights,
    metrics,
    keySignals,
  };
}

export function getBackendBaseUrl(apiConfig: ApiConfig): string {
  return normalizeBackendBaseUrl(apiConfig.endpointUrl || API_BASE_URL);
}

async function fetchJsonFromBackend<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit
): Promise<{ data: T; resolvedBaseUrl: string }> {
  const candidates =
    baseUrl !== DEFAULT_BACKEND_URL ? [baseUrl, DEFAULT_BACKEND_URL] : [baseUrl];
  let lastError: Error = new Error('Backend request failed');

  for (const candidate of candidates) {
    try {
      const res = await fetch(`${candidate}${path}`, init);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error(`Expected JSON from ${candidate}, received ${contentType || 'non-JSON'}`);
      }
      const data = (await res.json()) as T;
      return { data, resolvedBaseUrl: candidate };
    } catch (err) {
      if (init?.signal?.aborted) {
        throw err instanceof Error ? err : new Error('Request timed out');
      }
      lastError = err instanceof Error ? err : new Error('Network error');
    }
  }

  throw lastError;
}

export async function wakeBackendServer(
  apiConfig: ApiConfig
): Promise<{ resolvedBaseUrl: string }> {
  const baseUrl = getBackendBaseUrl(apiConfig);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(apiConfig.timeoutMs || 10000, 15000));

  try {
    const { resolvedBaseUrl } = await fetchJsonFromBackend<{ status?: string }>(
      baseUrl,
      '/health',
      { signal: controller.signal }
    );
    return { resolvedBaseUrl };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchIndianNewsFeed(
  params: { language?: 'all' | 'en' | 'bn'; sourceId?: string },
  apiConfig: ApiConfig
): Promise<{
  articles: IndianNewsArticle[];
  serverStatus: Record<string, string>;
  mode: 'live-server' | 'fallback';
  resolvedBaseUrl?: string;
  errorNote?: string;
}> {
  const { language = 'all', sourceId } = params;
  const baseUrl = getBackendBaseUrl(apiConfig);
  const query = new URLSearchParams({ language });
  if (sourceId) query.set('source_id', sourceId);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(apiConfig.timeoutMs || 10000, 15000));

  try {
    const { data, resolvedBaseUrl } = await fetchJsonFromBackend<{
      articles?: IndianNewsArticle[];
      serverStatus?: Record<string, string>;
    }>(baseUrl, `/news/feed?${query.toString()}`, {
      signal: controller.signal,
    });
    const liveArticles = Array.isArray(data.articles) ? data.articles : [];
    if (liveArticles.length > 0) {
      return {
        articles: liveArticles,
        serverStatus: data.serverStatus ?? {},
        mode: 'live-server',
        resolvedBaseUrl,
      };
    }
    throw new Error('No live RSS items returned from newspaper servers');
  } catch (err) {
    const fallback = FALLBACK_INDIAN_ARTICLES.filter(
      (a) =>
        (language === 'all' || a.language === language) &&
        (!sourceId || a.sourceId === sourceId)
    );
    return {
      articles: fallback,
      serverStatus: {},
      mode: 'fallback',
      errorNote:
        err instanceof Error
          ? `News server offline or unreachable (${err.message}). Showing offline Indian newspaper samples.`
          : 'Showing offline Indian newspaper samples.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function crossCheckIndianNewspapers(
  headline: string,
  apiConfig: ApiConfig
): Promise<{
  matches: MatchedArticle[];
  checkedSources: number;
  mode: 'live-server' | 'fallback';
}> {
  const baseUrl = getBackendBaseUrl(apiConfig);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(apiConfig.timeoutMs || 10000, 15000));

  try {
    const { data } = await fetchJsonFromBackend<{
      matches?: MatchedArticle[];
      checkedSources?: number;
    }>(baseUrl, '/news/cross-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ headline, language: 'all', limit: 5 }),
      signal: controller.signal,
    });
    return {
      matches: Array.isArray(data.matches) ? data.matches : [],
      checkedSources: data.checkedSources ?? 0,
      mode: 'live-server',
    };
  } catch {
    // Local fallback token overlap check against cached Indian articles
    const queryTokens = new Set(
      tokenizeWords(headline.toLowerCase()).filter((t) => t.length >= 3)
    );
    const matches: MatchedArticle[] = [];
    for (const art of FALLBACK_INDIAN_ARTICLES) {
      const artTokens = new Set(
        tokenizeWords(art.title.toLowerCase()).filter((t) => t.length >= 3)
      );
      const overlap = [...queryTokens].filter((t) => artTokens.has(t));
      if (overlap.length >= 2) {
        const unionSize = new Set([...queryTokens, ...artTokens]).size;
        matches.push({
          title: art.title,
          publisher: art.publisher,
          language: art.language,
          link: art.link,
          published: art.published,
          similarity: Math.round((overlap.length / Math.max(1, unionSize)) * 100),
        });
      }
    }
    return {
      matches,
      checkedSources: FALLBACK_INDIAN_ARTICLES.length,
      mode: 'fallback',
    };
  } finally {
    clearTimeout(timer);
  }
}

const TRANSIENT_RETRY_STATUSES = new Set([405, 502, 503]);

async function postVerifyWithWakeRetry(
  verifyUrl: string,
  healthUrl: string,
  requestBody: string,
  timeoutMs: number
): Promise<unknown> {
  const sendVerify = async (): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(verifyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: requestBody,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let response = await sendVerify();
  const contentType = response.headers.get('content-type') ?? '';
  const shouldWakeAndRetry =
    TRANSIENT_RETRY_STATUSES.has(response.status) ||
    (response.ok && !contentType.includes('application/json'));

  if (shouldWakeAndRetry) {
    const wakeController = new AbortController();
    const wakeTimer = setTimeout(() => wakeController.abort(), Math.min(5000, timeoutMs));
    try {
      await fetch(healthUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: wakeController.signal,
      }).catch(() => undefined);
    } finally {
      clearTimeout(wakeTimer);
    }
    response = await sendVerify();
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ML API`);
  }

  const finalContentType = response.headers.get('content-type') ?? '';
  if (!finalContentType.includes('application/json')) {
    throw new Error(`Expected JSON from ML API (${finalContentType || 'non-JSON response'})`);
  }

  return response.json();
}

export async function analyzeNewsArticle(
  params: {
    headline: string;
    body: string;
    sourceUrl?: string;
    incidentDate?: string;
    modelId: ModelId;
  },
  apiConfig: ApiConfig
): Promise<PredictionResult> {
  const { headline, body, sourceUrl = '', incidentDate = '', modelId } = params;
  const isoIncidentDate = toIsoDateString(incidentDate);

  if (!apiConfig.useRemoteApi) {
    await new Promise((resolve) => setTimeout(resolve, 260));
    return runLocalInference(headline, body, sourceUrl, modelId, isoIncidentDate);
  }

  const verifyUrl = resolveVerifyUrl(apiConfig.endpointUrl);
  const healthUrl = `${getBackendBaseUrl(apiConfig)}/health`;
  const timeoutMs = Math.max(apiConfig.timeoutMs || 10000, 12000);
  const requestBody = JSON.stringify({
    title: headline,
    body,
    text: body,
    url: sourceUrl || undefined,
    incident_date: isoIncidentDate || null,
    model: modelId,
  });
  const start = performance.now();

  const rawPayload: unknown = await postVerifyWithWakeRetry(
    verifyUrl,
    healthUrl,
    requestBody,
    timeoutMs
  );
  const payload =
    rawPayload && typeof rawPayload === 'object'
      ? (rawPayload as Record<string, unknown>)
      : {};
  const localFallback = runLocalInference(headline, body, sourceUrl, modelId);

    const rawRealProb =
      typeof payload.real_prob === 'number'
        ? payload.real_prob
        : typeof payload.real_probability === 'number'
          ? payload.real_probability
          : undefined;
    const realProb =
      typeof rawRealProb === 'number' && Number.isFinite(rawRealProb)
        ? Number((rawRealProb <= 1 ? rawRealProb * 100 : rawRealProb).toFixed(1))
        : localFallback.realProbability;

    const rawFakeProb = typeof payload.fake_prob === 'number' ? payload.fake_prob : undefined;
    const fakeProb =
      typeof rawFakeProb === 'number' && Number.isFinite(rawFakeProb)
        ? Number((rawFakeProb <= 1 ? rawFakeProb * 100 : rawFakeProb).toFixed(1))
        : Number((100 - realProb).toFixed(1));

    const rawVerdict = typeof payload.verdict === 'string' ? payload.verdict.toUpperCase() : '';
    const verdict: VerdictLabel =
      rawVerdict === 'REAL' || rawVerdict === 'VERIFIED'
        ? 'REAL'
        : rawVerdict === 'FAKE'
          ? 'FAKE'
          : rawVerdict === 'UNCERTAIN'
            ? 'UNCERTAIN'
            : realProb >= 58
              ? 'REAL'
              : fakeProb >= 58
                ? 'FAKE'
                : 'UNCERTAIN';

    const confidence =
      typeof payload.confidence === 'number' && Number.isFinite(payload.confidence)
        ? Number(payload.confidence.toFixed(1))
        : Number(Math.max(realProb, fakeProb).toFixed(1));

    const modelBreakdown =
      payload.model_breakdown && typeof payload.model_breakdown === 'object'
        ? (payload.model_breakdown as Record<string, number>)
        : undefined;

    const matchedArticles = Array.isArray(payload.matched_articles)
      ? (payload.matched_articles as MatchedArticle[])
      : undefined;

    const isEnsemble = Boolean(modelBreakdown || typeof payload.real_prob === 'number');
    const indianContext =
      typeof payload.indian_context === 'boolean'
        ? payload.indian_context
        : localFallback.indianContext;

    return {
      ...localFallback,
      headline:
        typeof payload.headline === 'string' && payload.headline.trim()
          ? payload.headline
          : localFallback.headline,
      modelName: isEnsemble ? 'SVM Ensemble (WELFake + IFND)' : localFallback.modelName,
      verdict,
      realProbability: realProb,
      fakeProbability: fakeProb,
      confidence,
      latencyMs: Math.round(performance.now() - start),
      engineMode: isEnsemble ? 'svm-ensemble' : 'remote-api',
      summary:
        typeof payload.summary === 'string'
          ? payload.summary
          : typeof payload.explanation === 'string'
            ? payload.explanation
            : `Live ML API verdict: ${verdict} (${confidence}% confidence).`,
      sourceTrustNote:
        typeof payload.source_trust_note === 'string'
          ? payload.source_trust_note
          : localFallback.sourceTrustNote,
      newsSummary:
        typeof payload.news_summary === 'string' ? payload.news_summary : undefined,
      matchedArticles,
      checkedSources:
        typeof payload.checked_sources === 'number' ? payload.checked_sources : undefined,
      indianContext,
      modelBreakdown,
      incidentDate:
        toIsoDateString(
          typeof payload.incident_date === 'string' ? payload.incident_date : isoIncidentDate
        ) || undefined,
    };
}
