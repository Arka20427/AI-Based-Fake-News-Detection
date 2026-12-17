import { INDIAN_NEWS_SOURCES } from '../data/indianNewspapers';

const ENGLISH_INDIAN_KEYWORDS = [
  'india',
  'indian',
  'bharat',
  'modi',
  'pm modi',
  'amit shah',
  'mamata',
  'rahul gandhi',
  'rbi',
  'reserve bank',
  'isro',
  'sebi',
  'trai',
  'epfo',
  'uidai',
  'aadhaar',
  'aadhar',
  'pan card',
  'upi',
  'paytm',
  'phonepe',
  'gpay',
  'bhim',
  'sbi',
  'hdfc',
  'icici',
  'rupee',
  'rupees',
  'inr',
  'lakh',
  'crore',
  'delhi',
  'new delhi',
  'mumbai',
  'kolkata',
  'calcutta',
  'chennai',
  'bengaluru',
  'bangalore',
  'hyderabad',
  'lok sabha',
  'rajya sabha',
  'parliament',
  'bjp',
  'tmc',
  'congress',
  'election commission',
  'supreme court of india',
  'pib',
  'cert-in',
  '1930',
  'cybercrime.gov.in',
  'kashmir',
  'gujarat',
  'maharashtra',
  'uttar pradesh',
  'west bengal',
  'bengal',
  'bangla',
  'bihar',
  'punjab',
  'rajasthan',
  'odisha',
  'assam',
  'kerala',
  'telangana',
  'andhra pradesh',
];

const BENGALI_INDIAN_KEYWORDS = [
  'ভারত',
  'ভারতীয়',
  'পশ্চিমবঙ্গ',
  'কলকাতা',
  'নবান্ন',
  'বাংলা',
  'রাজ্য',
  'রিজার্ভ ব্যাঙ্ক',
  'আধার',
  'প্যান',
  'ইউপিআই',
  'ডিজিটাল পেমেন্ট',
  'টাকা',
  'রুপি',
  'কেন্দ্রীয়',
  'সরকারি',
  'নির্বাচন',
  'হেল্পলাইন',
  '১৯৩০',
  'প্রধানমন্ত্রী',
  'মুখ্যমন্ত্রী',
  'মেট্রো',
  'ইসরো',
  'সিবিআই',
  'হাইকোর্ট',
  'পুলিশ',
  'দফতর',
];

const INDIAN_DOMAIN_SUFFIXES = INDIAN_NEWS_SOURCES.map((s) => s.domain.split('/')[0].toLowerCase());

export interface IndianContextMatch {
  isIndian: boolean;
  reasons: string[];
}

export function detectIndianContext(
  texts: Array<string | undefined | null>,
  urls: Array<string | undefined | null> = []
): IndianContextMatch {
  const combined = texts.filter(Boolean).join(' ');
  const reasons: string[] = [];

  for (const kw of ENGLISH_INDIAN_KEYWORDS) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^\\w])${escaped}([^\\w]|$)`, 'i').test(combined)) {
      reasons.push(`Keyword: ${kw}`);
      if (reasons.length >= 3) break;
    }
  }

  for (const bnKw of BENGALI_INDIAN_KEYWORDS) {
    if (combined.includes(bnKw)) {
      reasons.push(`Bengali/Indian term: ${bnKw}`);
      if (reasons.length >= 4) break;
    }
  }

  // Any Bengali Unicode text combined with Indian/digital/news framing
  if (/[\u0980-\u09FF]{3,}/.test(combined) && reasons.length === 0) {
    reasons.push('Bengali regional news/forward script');
  }

  for (const rawUrl of urls) {
    if (!rawUrl) continue;
    const trimmed = rawUrl.trim().toLowerCase();
    try {
      const hostname = new URL(trimmed).hostname.toLowerCase();
      if (
        /\.in$/i.test(hostname) ||
        INDIAN_DOMAIN_SUFFIXES.some((dom) => hostname === dom || hostname.endsWith(`.${dom}`)) ||
        /(bengal|india|bharat|kolkata|delhi)/i.test(hostname)
      ) {
        reasons.push(`Indian domain/host: ${hostname}`);
        break;
      }
    } catch {
      if (trimmed.includes('.in/') || /(bengal|india|bharat)/i.test(trimmed)) {
        reasons.push('Indian URL pattern');
        break;
      }
    }
  }

  if (/indian-news context/i.test(combined)) {
    reasons.push('Backend Indian-news classifier signal');
  }

  return {
    isIndian: reasons.length > 0,
    reasons,
  };
}
