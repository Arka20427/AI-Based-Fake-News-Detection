import { ModelBenchmark, SampleArticle } from '../types/detector';

export const DATASET_STATS = {
  welfake: {
    name: 'WELFake Dataset',
    source: 'https://zenodo.org/records/4561253',
    rawRows: 72134,
    cleanedRecords: 61280,
    trainSamples: 49024,
    internalTestSamples: 12256,
    trainSplitPct: 80,
    testSplitPct: 20,
    conflictingRemoved: 6,
    duplicateTitlesRemoved: 9786,
    realCount: 37106,
    fakeCount: 35028,
  },
  fakenewsnet: {
    name: 'FakeNewsNet (External Test)',
    externalTestSamples: 21591,
    sources: ['PolitiFact', 'GossipCop'],
    purpose: 'Cross-domain generalization evaluation',
  },
};

export const MODEL_BENCHMARKS: ModelBenchmark[] = [
  {
    id: 'distilbert',
    name: 'DistilBERT-Base Classifier',
    architecture: '6-layer Transformer (768d) + Linear Head',
    welfakeAccuracy: 96.4,
    fakenewsnetAccuracy: 88.7,
    f1Score: 0.963,
    rocAuc: 0.991,
    avgLatencyMs: 64,
    precisionReal: 0.961,
    recallReal: 0.968,
    precisionFake: 0.967,
    recallFake: 0.959,
    description:
      'Contextual transformer fine-tuned on normalized WELFake headlines & article leads. Best cross-domain generalization on FakeNewsNet.',
    confusionMatrix: { tn: 6628, fp: 219, fn: 222, tp: 5187 },
  },
  {
    id: 'bilstm',
    name: 'Bi-LSTM + Attention',
    architecture: '2-layer Bidirectional LSTM (GloVe 300d)',
    welfakeAccuracy: 94.1,
    fakenewsnetAccuracy: 83.2,
    f1Score: 0.94,
    rocAuc: 0.978,
    avgLatencyMs: 38,
    precisionReal: 0.938,
    recallReal: 0.945,
    precisionFake: 0.944,
    recallFake: 0.936,
    description:
      'Sequential recurrent model capturing syntactic phrasing, hedge markers, and clickbait clause ordering.',
    confusionMatrix: { tn: 6470, fp: 377, fn: 346, tp: 5063 },
  },
  {
    id: 'tfidf-logreg',
    name: 'TF-IDF + Logistic Regression',
    architecture: 'N-gram (1,3) TF-IDF (50k) + L2 LogReg',
    welfakeAccuracy: 92.6,
    fakenewsnetAccuracy: 79.4,
    f1Score: 0.925,
    rocAuc: 0.969,
    avgLatencyMs: 9,
    precisionReal: 0.922,
    recallReal: 0.932,
    precisionFake: 0.93,
    recallFake: 0.919,
    description:
      'Fast, interpretable linear baseline highlighting exact lexical n-gram weights with sub-10ms inference.',
    confusionMatrix: { tn: 6381, fp: 466, fn: 441, tp: 4968 },
  },
  {
    id: 'passive-aggressive',
    name: 'Passive-Aggressive Classifier',
    architecture: 'TF-IDF (1,2) + Online Margin Classifier',
    welfakeAccuracy: 91.8,
    fakenewsnetAccuracy: 77.9,
    f1Score: 0.917,
    rocAuc: 0.961,
    avgLatencyMs: 7,
    precisionReal: 0.915,
    recallReal: 0.924,
    precisionFake: 0.921,
    recallFake: 0.911,
    description:
      'Lightweight online linear classifier suited for streaming headline triage and low-memory edge inference.',
    confusionMatrix: { tn: 6326, fp: 521, fn: 482, tp: 4927 },
  },
];

export const SAMPLE_ARTICLES: SampleArticle[] = [
  {
    id: 'sample-real-1',
    tag: 'Wire Report · Politics',
    expectedLabel: 'REAL',
    corpusOrigin: 'WELFake (Reuters-style)',
    headline:
      'Senate Committee Schedules Testimony on Federal Election Cybersecurity Measures for Tuesday',
    sourceUrl: 'https://www.reuters.com/world/us/senate-committee-cybersecurity-testimony',
    body:
      'WASHINGTON (Reuters) - Senior officials from the Cybersecurity and Infrastructure Security Agency are scheduled to testify before the Senate Intelligence Committee on Tuesday, according to a committee notice released Sunday. Lawmakers are reviewing funding requests for state election offices ahead of the upcoming fiscal year. Spokespersons for both the majority and minority committee leaders confirmed that portions of the briefing will be open to the public, while classified threat assessments will remain in closed session.',
  },
  {
    id: 'sample-fake-1',
    tag: 'Viral Clickbait · Politics',
    expectedLabel: 'FAKE',
    corpusOrigin: 'WELFake (Hyperpartisan sample)',
    headline:
      'UNBELIEVABLE! SECRET COURT ORDERS OFFICIALS TO PAY $400 MILLION IN SHOCKING COVER-UP RIGHT NOW!!',
    sourceUrl: 'https://truth-patriot-alerts.example.net/breaking-coverup',
    body:
      'Share this before they delete it! Sources inside Washington just leaked BOMBSHELL documents proving the mainstream media has been hiding a $400 million secret payout from the public for months. Nobody in Congress wants you to see what really happened behind closed doors, and outraged citizens are demanding immediate arrests before tomorrow morning!',
  },
  {
    id: 'sample-real-2',
    tag: 'Science & Policy',
    expectedLabel: 'REAL',
    corpusOrigin: 'Wire Dispatch',
    headline:
      'European Central Bank Holds Benchmark Interest Rate Steady Amid Moderating Inflation',
    sourceUrl: 'https://www.apnews.com/article/ecb-interest-rates-inflation-policy',
    body:
      'FRANKFURT (AP) - The European Central Bank left its benchmark deposit rate unchanged at 3.25 percent on Thursday, citing steady progress toward its two percent inflation target. In a press conference following the Governing Council meeting, policymakers noted that wage growth has cooled gradually over the past two quarters, though energy price volatility remains a near-term risk.',
  },
  {
    id: 'sample-fake-2',
    tag: 'Health Misinformation',
    expectedLabel: 'FAKE',
    corpusOrigin: 'FakeNewsNet-style',
    headline:
      'DOCTORS EXPOSED: Miracle Kitchen Spice Cures All Chronic Inflammation Overnight, Big Pharma Furious!',
    sourceUrl: 'https://natural-miracle-insider.example.org/pharma-exposed',
    body:
      'THEY DO NOT WANT YOU TO KNOW THIS! A suppressed study allegedly buried by pharmaceutical executives proves that mixing two common pantry ingredients eliminates joint pain in 24 hours. Thousands of readers say their doctors were left speechless after trying this banned home remedy.',
  },
  {
    id: 'sample-bn-real',
    tag: 'বাংলা সংবাদ · Real',
    expectedLabel: 'REAL',
    corpusOrigin: 'Indian Bengali Broadsheet',
    headline:
      'রাজ্যে ডিজিটাল সাইবার সুরক্ষা পরিকাঠামো উন্নয়নে নতুন নির্দেশিকা জারি প্রশাসনের',
    sourceUrl: 'https://www.anandabazar.com/',
    body:
      'কলকাতা - রাজ্য প্রশাসনের দফতরগুলিতে তথ্য সুরক্ষা এবং ভুয়ো বার্তা রুখতে নতুন সাইবার প্রোটোকল চালুর কথা জানানো হয়েছে বলে সরকারি সূত্রে খবর। বৈঠক শেষে কর্তৃপক্ষ জানিয়েছে, নাগরিকদের ১৯৩০ হেল্পলাইনে দ্রুত অভিযোগ জানাতে সচেতন করা হবে।',
  },
  {
    id: 'sample-bn-fake',
    tag: 'বাংলা গুজব · Fake',
    expectedLabel: 'FAKE',
    corpusOrigin: 'Viral Forward Pattern',
    headline:
      'বিস্ফোরক ফাঁস! গোপন নির্দেশে রাতারাতি বন্ধ হচ্ছে সমস্ত ডিজিটাল পেমেন্ট, মুছে ফেলার আগে শেয়ার করুন!!',
    sourceUrl: 'https://viral-bengal-alerts.example.net/secret-news',
    body:
      'অবিশ্বাস্য চমকপ্রদ খবর! মুছে ফেলার আগে এখনই শেয়ার করুন! কোনো সরকারি দফতর আপনাকে সত্য জানাবে না, রাতারাতি সব বন্ধ হয়ে যাবে বলে গুজব ছড়াচ্ছে।',
  },
];
