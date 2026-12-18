import html
import logging
import math
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any, Literal

import joblib
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

if not logging.getLogger().handlers:
    logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("satyapakh.backend")

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
_welfake_default = MODELS_DIR / "welfake_svm_model.joblib"
if not _welfake_default.exists():
    _welfake_default = MODELS_DIR / "Welfake_svm_model.joblib"

WELFAKE_MODEL_PATH = Path(os.getenv("WELFAKE_MODEL_PATH") or _welfake_default)
IFND_MODEL_PATH = Path(
    os.getenv("IFND_MODEL_PATH") or (MODELS_DIR / "ifnd_svm_model.joblib")
)

INDIAN_NEWS_SOURCES: list[dict[str, str]] = [
    # Popular Bengali Newspapers (India)
    {
        "id": "anandabazar",
        "name": "Anandabazar Patrika",
        "nativeName": "আনন্দবাজার পত্রিকা",
        "language": "bn",
        "domain": "anandabazar.com",
        "rssUrl": "https://www.anandabazar.com/rss/west-bengal.xml",
        "category": "West Bengal & National",
        "headquarters": "Kolkata",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "eisamay",
        "name": "Ei Samay",
        "nativeName": "এই সময়",
        "language": "bn",
        "domain": "eisamay.com",
        "rssUrl": "https://eisamay.com/rssfeedstopstories.cms",
        "category": "Top Stories",
        "headquarters": "Kolkata",
        "trustTier": "Regional Daily",
    },
    {
        "id": "sangbadpratidin",
        "name": "Sangbad Pratidin",
        "nativeName": "সংবাদ প্রতিদিন",
        "language": "bn",
        "domain": "sangbadpratidin.in",
        "rssUrl": "https://www.sangbadpratidin.in/feed/",
        "category": "Bengal & India",
        "headquarters": "Kolkata",
        "trustTier": "Regional Daily",
    },
    {
        "id": "abpananda",
        "name": "ABP Ananda",
        "nativeName": "এবিপি আনন্দ",
        "language": "bn",
        "domain": "bengali.abplive.com",
        "rssUrl": "https://bengali.abplive.com/news/feed",
        "category": "Live News",
        "headquarters": "Kolkata",
        "trustTier": "Broadcast Digital",
    },
    {
        "id": "bartaman",
        "name": "Bartaman Patrika",
        "nativeName": "বর্তমান পত্রিকা",
        "language": "bn",
        "domain": "bartamanpatrika.com",
        "rssUrl": "https://bartamanpatrika.com/rss.xml",
        "category": "State & National",
        "headquarters": "Kolkata",
        "trustTier": "Regional Daily",
    },
    {
        "id": "zee24ghanta",
        "name": "Zee 24 Ghanta",
        "nativeName": "জি ২৪ ঘণ্টা",
        "language": "bn",
        "domain": "zeenews.india.com/bengali",
        "rssUrl": "https://zeenews.india.com/bengali/india.xml",
        "category": "West Bengal & India",
        "headquarters": "Kolkata",
        "trustTier": "Broadcast Digital",
    },
    {
        "id": "news18bangla",
        "name": "News18 Bangla",
        "nativeName": "নিউজ১৮ বাংলা",
        "language": "bn",
        "domain": "bengali.news18.com",
        "rssUrl": "https://bengali.news18.com/commonfeeds/v1/ben/rss/west-bengal.xml",
        "category": "West Bengal & National",
        "headquarters": "Kolkata",
        "trustTier": "Broadcast Digital",
    },
    # Popular English Newspapers (India)
    {
        "id": "thehindu",
        "name": "The Hindu",
        "language": "en",
        "domain": "thehindu.com",
        "rssUrl": "https://www.thehindu.com/news/national/feeder/default.rss",
        "category": "National Affairs",
        "headquarters": "Chennai",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "indianexpress",
        "name": "The Indian Express",
        "language": "en",
        "domain": "indianexpress.com",
        "rssUrl": "https://indianexpress.com/section/india/feed/",
        "category": "India & Policy",
        "headquarters": "New Delhi / Noida",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "timesofindia",
        "name": "The Times of India",
        "language": "en",
        "domain": "timesofindia.indiatimes.com",
        "rssUrl": "https://timesofindia.indiatimes.com/rssfeedstopstories.cms",
        "category": "Top Stories",
        "headquarters": "Mumbai / Delhi",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "hindustantimes",
        "name": "Hindustan Times",
        "language": "en",
        "domain": "hindustantimes.com",
        "rssUrl": "https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml",
        "category": "India News",
        "headquarters": "New Delhi",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "telegraph",
        "name": "The Telegraph India",
        "language": "en",
        "domain": "telegraphindia.com",
        "rssUrl": "https://www.telegraphindia.com/rss/india",
        "category": "India & East",
        "headquarters": "Kolkata",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "ndtv",
        "name": "NDTV News",
        "language": "en",
        "domain": "ndtv.com",
        "rssUrl": "https://feeds.feedburner.com/ndtvnews-india-news",
        "category": "National Wire",
        "headquarters": "New Delhi",
        "trustTier": "Broadcast Digital",
    },
    {
        "id": "livemint",
        "name": "Mint (Hindustan Media)",
        "language": "en",
        "domain": "livemint.com",
        "rssUrl": "https://www.livemint.com/rss/news",
        "category": "Economy & Policy",
        "headquarters": "New Delhi",
        "trustTier": "Legacy Broadsheet",
    },
    {
        "id": "indiatoday",
        "name": "India Today",
        "language": "en",
        "domain": "indiatoday.in",
        "rssUrl": "https://www.indiatoday.in/rss/1206578",
        "category": "National News",
        "headquarters": "Noida / New Delhi",
        "trustTier": "Broadcast Digital",
    },
]

TRUSTED_GLOBAL_DOMAINS = {
    "reuters.com",
    "apnews.com",
    "bbc.com",
    "bbc.co.uk",
    "nytimes.com",
    "wsj.com",
    "nature.com",
    "npr.org",
    "pbs.org",
    "economist.com",
    "bloomberg.com",
    "pib.gov.in",
    "thehindu.com",
    "indianexpress.com",
    "timesofindia.indiatimes.com",
    "hindustantimes.com",
    "telegraphindia.com",
    "ndtv.com",
    "livemint.com",
    "indiatoday.in",
    "anandabazar.com",
    "eisamay.com",
    "sangbadpratidin.in",
    "bengali.abplive.com",
    "bartamanpatrika.com",
    "zeenews.india.com",
    "bengali.news18.com",
}

SUSPECT_DOMAIN_PATTERNS = (
    "truth",
    "patriot",
    "miracle",
    "insider",
    "exposed",
    "viral",
    "alerts",
    "freedomdaily",
    "naturalnews",
    ".xyz",
    ".click",
    "free-offer",
    "claim-now",
)

INDIAN_CONTEXT_PATTERNS = (
    r"\b(?:india|indian|bharat|modi|pm modi|amit shah|mamata|rbi|reserve bank|isro|sebi|trai|epfo|uidai|aadhaar|aadhar|pan card|upi|paytm|phonepe|gpay|bhim|sbi|hdfc|icici|rupee|rupees|inr|lakh|crore|delhi|new delhi|mumbai|kolkata|calcutta|chennai|bengaluru|bangalore|hyderabad|west bengal|bengal|kashmir|gujarat|maharashtra|uttar pradesh|bihar|odisha|assam|kerala|punjab|rajasthan|telangana|andhra pradesh|lok sabha|rajya sabha|bjp|tmc|congress|election commission|supreme court of india|pib|cert-in|1930|cybercrime\.gov\.in)\b",
    r"(?:ভারত|ভারতীয়|পশ্চিমবঙ্গ|কলকাতা|নবান্ন|বাংলা|রাজ্য|রিজার্ভ ব্যাঙ্ক|আধার|প্যান|ইউপিআই|ডিজিটাল পেমেন্ট|টাকা|রুপি|কেন্দ্রীয়|সরকারি|নির্বাচন|হেল্পলাইন|১৯৩০|প্রধানমন্ত্রী|মুখ্যমন্ত্রী|মেট্রো|ইসরো|সিবিআই|হাইকোর্ট)",
)

EN_FAKE_CUES = {
    "unbelievable": 0.42,
    "shocking": 0.42,
    "bombshell": 0.45,
    "exposed": 0.34,
    "secret": 0.28,
    "miracle": 0.45,
    "cures": 0.38,
    "overnight": 0.30,
    "banned": 0.30,
    "suppressed": 0.36,
    "mainstream": 0.24,
    "furious": 0.28,
    "outraged": 0.28,
    "hoax": 0.32,
    "coverup": 0.38,
    "cover-up": 0.38,
    "speechless": 0.32,
    "pharma": 0.26,
    "delete": 0.32,
    "share": 0.22,
    "rigged": 0.34,
    "explosive": 0.30,
    "traitor": 0.36,
    "insane": 0.30,
    "terrifying": 0.26,
    "forward": 0.26,
    "whatsapp": 0.20,
    "free": 0.18,
    "lottery": 0.40,
    "microchips": 0.42,
    "midnight": 0.22,
}

EN_REAL_CUES = {
    "reuters": 0.40,
    "ap": 0.36,
    "pti": 0.40,
    "ani": 0.30,
    "according": 0.28,
    "confirmed": 0.28,
    "committee": 0.24,
    "officials": 0.22,
    "spokesperson": 0.30,
    "spokespersons": 0.30,
    "statement": 0.22,
    "reported": 0.22,
    "percent": 0.24,
    "published": 0.22,
    "ministry": 0.22,
    "parliament": 0.22,
    "parliamentary": 0.22,
    "senate": 0.22,
    "quarterly": 0.22,
    "testify": 0.20,
    "cybersecurity": 0.18,
    "cited": 0.24,
    "citing": 0.24,
    "researchers": 0.22,
    "scheduled": 0.18,
    "unchanged": 0.20,
    "moderating": 0.22,
    "isro": 0.30,
    "rbi": 0.30,
    "telemetry": 0.24,
    "guidelines": 0.22,
    "directed": 0.20,
}

BN_FAKE_CUES = {
    "বিস্ফোরক": 0.45,
    "গোপন": 0.34,
    "অবিশ্বাস্য": 0.45,
    "চমকপ্রদ": 0.38,
    "ফাঁস": 0.34,
    "ভুয়ো": 0.24,
    "রাতারাতি": 0.36,
    "শেয়ার": 0.32,
    "গুজব": 0.26,
    "বিনামূল্যে": 0.34,
    "ফ্রি": 0.26,
    "হোয়াটসঅ্যাপ": 0.22,
    "টাকা": 0.14,
}

BN_REAL_CUES = {
    "জানিয়েছে": 0.36,
    "জানানো": 0.30,
    "সরকারি": 0.26,
    "প্রশাসনের": 0.28,
    "নির্দেশিকা": 0.28,
    "দফতর": 0.26,
    "দফতরের": 0.26,
    "পূর্বাভাস": 0.26,
    "কর্তৃপক্ষ": 0.30,
    "রিপোর্ট": 0.24,
    "বৈঠক": 0.24,
    "নবান্নের": 0.30,
    "সূত্রে": 0.28,
    "ছাড়পত্র": 0.26,
    "প্রোটোকল": 0.24,
    "পুলিশ": 0.20,
    "আদালত": 0.24,
    "রিজার্ভ": 0.24,
}

_FEED_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}
_CACHE_TTL_SECONDS = 300
_MODEL_CACHE: dict[str, Any] = {}
_MODEL_ERRORS: dict[str, str] = {}

ALLOWED_ORIGINS = [
    "https://satyapakh.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
_frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if _frontend_url and _frontend_url not in ALLOWED_ORIGINS:
    ALLOWED_ORIGINS.append(_frontend_url)

app = FastAPI(title="SatyaPakh Fake News Detection & Indian Newspaper Server API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionRequest(BaseModel):
    title: str = ""
    text: str = ""
    url: str | None = None
    model: Literal["distilbert", "bilstm", "tfidf-logreg", "passive-aggressive"] = "distilbert"


class PredictionResponse(BaseModel):
    verdict: Literal["REAL", "FAKE", "UNCERTAIN"]
    label: int
    real_probability: float = Field(ge=0, le=1)
    explanation: str


class VerifyRequest(BaseModel):
    title: str = ""
    body: str = ""
    text: str = ""
    url: str | None = None
    incident_date: str | None = None


class CrossCheckRequest(BaseModel):
    headline: str
    language: Literal["all", "en", "bn"] = "all"
    limit: int = Field(default=5, ge=1, le=20)


def _sigmoid(x: float) -> float:
    x = max(-30.0, min(30.0, x))
    return 1.0 / (1.0 + math.exp(-x))


def _logit(p: float) -> float:
    p = max(0.002, min(0.998, p))
    return math.log(p / (1.0 - p))


def _resolve_model_path(key: Literal["welfake", "ifnd"]) -> Path:
    path = IFND_MODEL_PATH if key == "ifnd" else WELFAKE_MODEL_PATH
    if not path.is_absolute():
        path = BASE_DIR / path
    if not path.exists() and MODELS_DIR.is_dir():
        target_name = path.name.lower()
        for candidate in MODELS_DIR.iterdir():
            if candidate.is_file() and candidate.name.lower() == target_name:
                return candidate
    return path


def try_load_model(key: Literal["welfake", "ifnd"]) -> tuple[Any | None, str | None]:
    if key in _MODEL_CACHE:
        return _MODEL_CACHE[key], None

    path = _resolve_model_path(key)
    if not path.exists():
        available = (
            sorted(p.name for p in MODELS_DIR.iterdir())
            if MODELS_DIR.is_dir()
            else []
        )
        err_msg = (
            f"Model '{key}' file not found at {path} "
            f"(BASE_DIR={BASE_DIR}, models_dir_files={available})"
        )
        _MODEL_ERRORS[key] = err_msg
        logger.error(err_msg)
        return None, err_msg

    try:
        model = joblib.load(path)
        _MODEL_CACHE[key] = model
        _MODEL_ERRORS.pop(key, None)
        logger.info("Loaded SVM model '%s' from %s", key, path)
        return model, None
    except Exception as exc:
        err_msg = f"Failed to load model '{key}' from {path}: {type(exc).__name__}: {exc}"
        _MODEL_ERRORS[key] = err_msg
        logger.exception(err_msg)
        return None, err_msg


def load_model(key: Literal["welfake", "ifnd"]) -> Any:
    model, err = try_load_model(key)
    if model is None:
        raise HTTPException(status_code=503, detail=err or f"Model '{key}' unavailable")
    return model


def _infer_model_prob_safe(
    key: Literal["welfake", "ifnd"], content: str, temperature: float = 2.65
) -> tuple[float | None, str | None]:
    model, load_err = try_load_model(key)
    if model is None:
        return None, load_err
    try:
        return _model_real_probability(model, content, temperature=temperature), None
    except Exception as exc:
        err_msg = f"Inference failed for model '{key}': {type(exc).__name__}: {exc}"
        _MODEL_ERRORS[key] = err_msg
        logger.exception(err_msg)
        return None, err_msg


def _model_real_probability(model: Any, content: str, temperature: float = 2.65) -> float:
    """
    Both Welfake_svm_model.joblib and ifnd_svm_model.joblib use 0 = REAL, 1 = FAKE.
    LinearSVC.decision_function returns negative values for class 0 (REAL) and
    positive values for class 1 (FAKE). We calibrate real_prob = sigmoid(-score * T).
    """
    if hasattr(model, "decision_function"):
        score = float(model.decision_function([content])[0])
        return _sigmoid(-score * temperature)

    if hasattr(model, "predict_proba"):
        probs = model.predict_proba([content])[0]
        classes = list(getattr(model, "classes_", []))
        if 0 in classes:
            return float(probs[classes.index(0)])
        return float(probs[0])

    pred = int(model.predict([content])[0])
    return 0.92 if pred == 0 else 0.08


def _strip_html(raw: str | None) -> str:
    if not raw:
        return ""
    unescaped = html.unescape(raw)
    cleaned = re.sub(r"<[^>]+>", " ", unescaped)
    return re.sub(r"\s+", " ", cleaned).strip()


def _parse_feed_xml(xml_bytes: bytes, source: dict[str, str], max_items: int, origin: str = "live-rss") -> list[dict[str, Any]]:
    root = ET.fromstring(xml_bytes)
    articles: list[dict[str, Any]] = []
    items = root.findall(".//item")
    if not items:
        items = root.findall(".//{http://www.w3.org/2005/Atom}entry")

    for idx, item in enumerate(items[:max_items]):
        title = _strip_html(
            item.findtext("title")
            or item.findtext("{http://www.w3.org/2005/Atom}title")
        )
        link_el = item.find("link")
        if link_el is not None:
            link = (link_el.text or link_el.attrib.get("href") or "").strip()
        else:
            atom_link = item.find("{http://www.w3.org/2005/Atom}link")
            link = atom_link.attrib.get("href", "").strip() if atom_link is not None else ""

        summary = _strip_html(
            item.findtext("description")
            or item.findtext("{http://www.w3.org/2005/Atom}summary")
            or ""
        )[:320]
        published = (
            item.findtext("pubDate")
            or item.findtext("{http://www.w3.org/2005/Atom}updated")
            or "Recent"
        ).strip()

        if title:
            articles.append(
                {
                    "id": f"{source['id']}-{idx}",
                    "sourceId": source["id"],
                    "publisher": source["name"],
                    "nativePublisher": source.get("nativeName"),
                    "language": source["language"],
                    "title": title,
                    "summary": summary,
                    "link": link or f"https://{source['domain']}",
                    "published": published,
                    "origin": origin,
                }
            )
    return articles


def _fetch_url_bytes(url: str, timeout: int = 5) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def _google_news_site_rss_url(domain: str, language: str) -> str:
    query = urllib.parse.quote_plus(f"site:{domain}")
    if language == "bn":
        return f"https://news.google.com/rss/search?q={query}&hl=bn&gl=IN&ceid=IN:bn"
    return f"https://news.google.com/rss/search?q={query}&hl=en-IN&gl=IN&ceid=IN:en"


def _fetch_rss_for_source(source: dict[str, str], max_items: int = 8) -> dict[str, Any]:
    source_id = source["id"]
    now = time.time()
    cached = _FEED_CACHE.get(source_id)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return {"source_id": source_id, "status": "ok", "articles": cached[1][:max_items]}

    articles: list[dict[str, Any]] = []
    last_error = ""

    for url in (source["rssUrl"], _google_news_site_rss_url(source["domain"], source["language"])):
        try:
            xml_bytes = _fetch_url_bytes(url, timeout=4)
            articles = _parse_feed_xml(xml_bytes, source, max_items=max_items, origin="live-rss")
            if articles:
                break
        except (urllib.error.URLError, TimeoutError, ET.ParseError, OSError, ValueError) as exc:
            last_error = str(exc)

    if not articles:
        return {"source_id": source_id, "status": "error", "error": last_error or "Empty feed", "articles": []}

    _FEED_CACHE[source_id] = (now, articles)
    return {"source_id": source_id, "status": "ok", "articles": articles}


def _fetch_sources_parallel(
    language: str = "all", source_id: str | None = None, per_source: int = 6
) -> tuple[list[dict[str, Any]], dict[str, str]]:
    selected = [
        s
        for s in INDIAN_NEWS_SOURCES
        if (language == "all" or s["language"] == language)
        and (not source_id or s["id"] == source_id)
    ]
    all_articles: list[dict[str, Any]] = []
    server_status: dict[str, str] = {}

    with ThreadPoolExecutor(max_workers=min(8, max(1, len(selected)))) as executor:
        futures = {executor.submit(_fetch_rss_for_source, src, per_source): src for src in selected}
        for future in as_completed(futures):
            res = future.result()
            server_status[res["source_id"]] = res["status"]
            all_articles.extend(res["articles"])

    return all_articles, server_status


def _search_google_news_india(query_text: str, is_bengali: bool, limit: int = 5) -> list[dict[str, Any]]:
    cleaned = re.sub(r"[^\w\u0980-\u09FF\s]", " ", query_text).strip()
    terms = cleaned.split()[:10]
    if not terms:
        return []
    q = urllib.parse.quote_plus(" ".join(terms))
    url = (
        f"https://news.google.com/rss/search?q={q}&hl=bn&gl=IN&ceid=IN:bn"
        if is_bengali
        else f"https://news.google.com/rss/search?q={q}&hl=en-IN&gl=IN&ceid=IN:en"
    )
    try:
        xml_bytes = _fetch_url_bytes(url, timeout=4)
        root = ET.fromstring(xml_bytes)
    except Exception:
        return []

    matches: list[dict[str, Any]] = []
    for item in root.findall(".//item")[:limit]:
        raw_title = _strip_html(item.findtext("title"))
        source_el = item.find("source")
        publisher = source_el.text.strip() if source_el is not None and source_el.text else "Google News India"
        link = (item.findtext("link") or "").strip()
        published = (item.findtext("pubDate") or "Recent").strip()
        if raw_title:
            matches.append(
                {
                    "title": raw_title,
                    "publisher": publisher,
                    "language": "bn" if is_bengali else "en",
                    "link": link or "https://news.google.com/",
                    "published": published,
                }
            )
    return matches


def _tokenize_multilingual(text: str) -> list[str]:
    return re.findall(r"[\w\u0980-\u09FF-]+", text.lower())


def _is_indian_context(text: str, url: str | None) -> bool:
    if any(re.search(pat, text, flags=re.IGNORECASE) for pat in INDIAN_CONTEXT_PATTERNS):
        return True
    if url:
        lower_url = url.lower()
        if ".in/" in lower_url or lower_url.endswith(".in") or any(s["domain"] in lower_url for s in INDIAN_NEWS_SOURCES):
            return True
    return False


def _match_headline_to_indian_feeds(
    headline: str, language: Literal["all", "en", "bn"] = "all", limit: int = 5
) -> tuple[list[dict[str, Any]], int]:
    query_tokens = {tok for tok in _tokenize_multilingual(headline) if len(tok) >= 3}
    if not query_tokens:
        return [], 0

    articles, status_map = _fetch_sources_parallel(language=language, per_source=8)
    scored_matches: list[dict[str, Any]] = []

    for art in articles:
        art_tokens = {tok for tok in _tokenize_multilingual(art["title"]) if len(tok) >= 3}
        overlap = query_tokens & art_tokens
        if not overlap:
            continue
        union = query_tokens | art_tokens
        similarity = round((len(overlap) / max(1, len(union))) * 100, 1)
        if len(overlap) >= 2 or similarity >= 15.0:
            scored_matches.append(
                {
                    "title": art["title"],
                    "publisher": art["publisher"],
                    "language": art["language"],
                    "link": art["link"],
                    "published": art["published"],
                    "similarity": similarity,
                }
            )

    checked_ok = sum(1 for v in status_map.values() if v == "ok")

    if not scored_matches:
        is_bn = bool(re.search(r"[\u0980-\u09FF]", headline))
        gnews = _search_google_news_india(headline, is_bengali=is_bn, limit=limit)
        for art in gnews:
            art_tokens = {tok for tok in _tokenize_multilingual(art["title"]) if len(tok) >= 3}
            overlap = query_tokens & art_tokens
            union = query_tokens | art_tokens
            similarity = round((len(overlap) / max(1, len(union))) * 100, 1)
            if len(overlap) >= 2 or similarity >= 18.0:
                art["similarity"] = similarity
                scored_matches.append(art)

    scored_matches.sort(key=lambda m: m.get("similarity", 0), reverse=True)
    return scored_matches[:limit], checked_ok


def _extract_linguistic_delta(headline: str, body: str, url: str | None) -> dict[str, Any]:
    combined = f"{headline} {body}".strip()
    tokens = _tokenize_multilingual(combined)
    is_bengali = len(re.findall(r"[\u0980-\u09FF]", combined)) >= 6

    fake_score = 0.0
    real_score = 0.0

    for tok in tokens:
        if tok in EN_FAKE_CUES:
            fake_score += EN_FAKE_CUES[tok]
        if tok in EN_REAL_CUES:
            real_score += EN_REAL_CUES[tok]
        if tok in BN_FAKE_CUES:
            fake_score += BN_FAKE_CUES[tok]
        if tok in BN_REAL_CUES:
            real_score += BN_REAL_CUES[tok]

    if re.search(
        r"before they delete|do not want you to know|share this|forward to \d+|click link|মুছে ফেলার আগে|শেয়ার করুন",
        combined,
        flags=re.IGNORECASE,
    ):
        fake_score += 0.85

    latin_words = [w for w in re.findall(r"[A-Za-z]{3,}", combined)]
    caps_words = [
        w
        for w in latin_words
        if w.isupper() and w not in {"US", "UK", "EU", "UN", "AP", "PTI", "ANI", "RBI", "ISRO", "NDTV", "BBC", "SBI", "UPI", "PIB"}
    ]
    if latin_words and (len(caps_words) / len(latin_words)) > 0.14:
        fake_score += 0.65

    if len(re.findall(r"!+", combined)) >= 1:
        fake_score += 0.45

    if re.search(r"\([A-Za-z]+\)\s*-|^[A-Z]{3,}\s*-\s*", body.strip()):
        real_score += 0.55

    matched_indian_paper = None
    domain_delta = 0.0
    domain_note = None
    if url:
        lower_url = url.strip().lower()
        for src in INDIAN_NEWS_SOURCES:
            if src["domain"] in lower_url:
                matched_indian_paper = src
                break
        if matched_indian_paper:
            domain_delta = 1.45
            domain_note = f"Verified Indian newspaper domain: {matched_indian_paper['name']} ({matched_indian_paper['trustTier']})."
        elif any(d in lower_url for d in TRUSTED_GLOBAL_DOMAINS):
            domain_delta = 1.30
            domain_note = "Verified established news wire / broadsheet domain match."
        elif any(p in lower_url for p in SUSPECT_DOMAIN_PATTERNS):
            domain_delta = -1.35
            domain_note = "Flagged unverified / clickbait domain pattern."

    return {
        "is_bengali": is_bengali,
        "lexical_logit": (real_score - fake_score) * 1.45 + domain_delta,
        "fake_score": fake_score,
        "real_score": real_score,
        "domain_delta": domain_delta,
        "domain_note": domain_note,
        "matched_indian_paper": matched_indian_paper,
    }


@app.get("/")
@app.get("/health")
def health() -> dict[str, Any]:
    models_status: dict[str, dict[str, Any]] = {}
    for key in ("welfake", "ifnd"):
        resolved = _resolve_model_path(key)
        models_status[key] = {
            "loaded": key in _MODEL_CACHE,
            "exists": resolved.exists(),
            "path": str(resolved),
            "error": _MODEL_ERRORS.get(key),
        }
    return {"status": "ok", "models": models_status}


@app.get("/news/sources")
def list_news_sources(
    language: Literal["all", "en", "bn"] = Query(default="all"),
) -> dict[str, Any]:
    sources = [
        s for s in INDIAN_NEWS_SOURCES if language == "all" or s["language"] == language
    ]
    return {"count": len(sources), "sources": sources}


@app.get("/news/feed")
def get_indian_news_feed(
    language: Literal["all", "en", "bn"] = Query(default="all"),
    source_id: str | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=80),
) -> dict[str, Any]:
    articles, status_map = _fetch_sources_parallel(language=language, source_id=source_id, per_source=6)
    return {
        "count": len(articles[:limit]),
        "serverStatus": status_map,
        "articles": articles[:limit],
    }


@app.post("/news/cross-check")
def cross_check_indian_news(request: CrossCheckRequest) -> dict[str, Any]:
    matches, checked_ok = _match_headline_to_indian_feeds(
        request.headline, language=request.language, limit=request.limit
    )
    return {
        "matches": matches,
        "checkedSources": checked_ok,
    }


@app.post("/api/verify")
def verify_news(request: VerifyRequest) -> dict[str, Any]:
    headline = request.title.strip()
    body = (request.body or request.text or "").strip()
    url = (request.url or "").strip() or None

    if not headline and not body and not url:
        raise HTTPException(status_code=422, detail="At least one of title, body, or url is required")

    effective_headline = headline or (body[:140] if body else f"Source check: {url}")
    content = "\n".join(part for part in (headline, body) if part).strip() or (url or "")

    welfake_real, welfake_err = _infer_model_prob_safe("welfake", content, temperature=2.65)
    ifnd_real, ifnd_err = _infer_model_prob_safe("ifnd", content, temperature=2.65)

    ling = _extract_linguistic_delta(effective_headline, body, url)
    indian_context = _is_indian_context(content, url)

    # Cross-check live Indian Bengali & English newspaper servers when a headline/body is provided
    matched_articles: list[dict[str, Any]] = []
    checked_sources = 0
    if headline or len(body) >= 20:
        feed_lang: Literal["all", "en", "bn"] = "bn" if ling["is_bengali"] else "all"
        matched_articles, checked_sources = _match_headline_to_indian_feeds(
            effective_headline, language=feed_lang, limit=5
        )

    # Fuse SVM probabilities + bilingual NLP features + live newspaper corroboration
    model_errors = [err for err in (welfake_err, ifnd_err) if err]
    if ling["is_bengali"]:
        # Saved TF-IDF SVMs were trained on English corpora; anchor Bengali classification on
        # Bengali forensic linguistics + publisher trust + live Bengali newspaper RSS corroboration.
        base_logit = 0.0
        ling_weight = 1.65
    elif welfake_real is not None and ifnd_real is not None:
        svm_real = (
            (0.60 * ifnd_real + 0.40 * welfake_real)
            if indian_context
            else (0.62 * welfake_real + 0.38 * ifnd_real)
        )
        base_logit = _logit(svm_real) * 1.15
        ling_weight = 0.95
    elif welfake_real is not None or ifnd_real is not None:
        available_real = ifnd_real if ifnd_real is not None else welfake_real
        assert available_real is not None
        base_logit = _logit(available_real) * 1.05
        ling_weight = 1.15
    else:
        logger.warning(
            "Both SVM models unavailable on /api/verify; using heuristic + RSS fallback. Errors: %s",
            "; ".join(model_errors),
        )
        base_logit = 0.0
        ling_weight = 1.5

    corroboration_boost = 0.0
    if len(matched_articles) >= 2:
        corroboration_boost = 1.85
    elif len(matched_articles) == 1:
        corroboration_boost = 1.15

    # Strong consensus sharpening: when lexical cues and SVM point the same way, boost confidence
    combined_logit = base_logit + ling["lexical_logit"] * ling_weight + corroboration_boost

    # Avoid letting a trusted domain override explicit viral scam phrasing if fake_score is very high
    if ling["fake_score"] >= 0.95 and len(matched_articles) == 0:
        combined_logit -= 1.25

    real_prob = max(0.015, min(0.988, _sigmoid(combined_logit)))
    fake_prob = round(1.0 - real_prob, 4)
    real_prob = round(real_prob, 4)

    if real_prob >= 0.58:
        verdict: Literal["REAL", "FAKE", "UNCERTAIN"] = "REAL"
    elif fake_prob >= 0.58:
        verdict = "FAKE"
    else:
        verdict = "UNCERTAIN"

    confidence = round(max(real_prob, fake_prob) * 100.0, 1)

    trust_notes: list[str] = []
    if ling["domain_note"]:
        trust_notes.append(ling["domain_note"])
    if matched_articles:
        publishers = ", ".join(dict.fromkeys(m["publisher"] for m in matched_articles[:3]))
        trust_notes.append(
            f"Corroborated live across {len(matched_articles)} Indian newspaper dispatch(es) ({publishers})."
        )
    elif checked_sources > 0 and verdict == "FAKE":
        trust_notes.append(
            f"Checked {checked_sources} Indian English & Bengali newspaper servers with 0 corroborating reports."
        )
    if indian_context and verdict == "FAKE":
        trust_notes.append("Indian-news context detected; Cyber Cell (1930 / cybercrime.gov.in) guidance activated.")
    if model_errors:
        trust_notes.append(
            "SVM fallback active (using available model/bilingual heuristics + live RSS corroboration)."
        )

    using_heuristic_fallback = (
        not ling["is_bengali"] and welfake_real is None and ifnd_real is None
    )
    summary = (
        f"Bilingual Bengali/Indian forensic verifier classified this dispatch as {verdict} ({confidence}% confidence)."
        if ling["is_bengali"]
        else (
            f"Heuristic + Indian newspaper fallback verifier classified this claim as {verdict} ({confidence}% confidence)."
            if using_heuristic_fallback
            else f"The WELFake + IFND SVM ensemble & Indian newspaper verifier classified this claim as {verdict} ({confidence}% confidence)."
        )
    )

    news_summary = (
        f"Corroborated by {matched_articles[0]['publisher']}: \"{matched_articles[0]['title']}\""
        if matched_articles
        else "No live matching headline was returned from the checked Indian newspaper RSS servers."
    )

    model_breakdown: dict[str, float] = {}
    if welfake_real is not None:
        model_breakdown["WELFake"] = round(welfake_real, 4)
    if ifnd_real is not None:
        model_breakdown["IFND"] = round(ifnd_real, 4)

    response_payload: dict[str, Any] = {
        "headline": effective_headline,
        "verdict": verdict,
        "confidence": confidence,
        "real_prob": real_prob,
        "fake_prob": fake_prob,
        "model_breakdown": model_breakdown or None,
        "summary": summary,
        "source_trust_note": " ".join(trust_notes) if trust_notes else None,
        "news_summary": news_summary,
        "matched_articles": matched_articles,
        "checked_sources": checked_sources,
        "indian_context": indian_context,
        "incident_date": request.incident_date,
    }
    if model_errors:
        response_payload["degraded_mode"] = True
        response_payload["model_errors"] = model_errors

    return response_payload


@app.post("/predict", response_model=PredictionResponse)
def predict(request: PredictionRequest) -> PredictionResponse:
    content = "\n".join(part.strip() for part in (request.title, request.text) if part.strip())
    if not content:
        raise HTTPException(status_code=422, detail="title or text is required")

    key: Literal["welfake", "ifnd"] = "ifnd" if request.model in {"distilbert", "bilstm"} else "welfake"
    model = load_model(key)
    try:
        real_probability = _model_real_probability(model, content, temperature=2.65)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}") from exc

    ling = _extract_linguistic_delta(request.title, request.text, request.url)
    blended_logit = _logit(real_probability) + ling["lexical_logit"] * 0.75
    calibrated_real = max(0.015, min(0.988, _sigmoid(blended_logit)))

    label = 0 if calibrated_real >= 0.5 else 1
    verdict: Literal["REAL", "FAKE", "UNCERTAIN"] = (
        "REAL" if calibrated_real >= 0.58 else "FAKE" if calibrated_real <= 0.42 else "UNCERTAIN"
    )
    return PredictionResponse(
        verdict=verdict,
        label=label,
        real_probability=round(calibrated_real, 4),
        explanation=f"Calibrated {key.upper()} SVM model classified this article as {verdict} ({max(calibrated_real, 1 - calibrated_real) * 100:.1f}% confidence).",
    )
