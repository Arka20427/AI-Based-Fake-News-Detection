export const DEFAULT_BACKEND_URL = 'https://satyapakh-backend.vercel.app';

/**
 * Normalizes a backend base URL from Vite env vars or runtime config:
 * - trims whitespace and surrounding quotes
 * - unwraps accidental Markdown link formatting (`[label](url)` or `<url>`)
 * - strips trailing slashes and known endpoint suffixes
 * - prevents relative paths or the frontend origin from acting as the ML backend
 */
export function normalizeBackendBaseUrl(rawUrl?: string): string {
  if (!rawUrl) return DEFAULT_BACKEND_URL;

  let cleaned = rawUrl.trim().replace(/^['"]+|['"]+$/g, '');

  const markdownLinkMatch = cleaned.match(/^\[[^\]]*\]\(([^)]+)\)$/);
  if (markdownLinkMatch?.[1]) {
    cleaned = markdownLinkMatch[1].trim().split(/\s+/)[0];
  }

  cleaned = cleaned
    .replace(/^<(.+)>$/, '$1')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(?:api\/verify|predict|health|news\/(?:feed|sources|cross-check))$/i, '')
    .replace(/\/+$/, '');

  if (!/^https?:\/\//i.test(cleaned)) {
    return DEFAULT_BACKEND_URL;
  }

  try {
    const parsed = new URL(cleaned);
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return DEFAULT_BACKEND_URL;
    }
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return DEFAULT_BACKEND_URL;
  }
}

export const API_BASE_URL = normalizeBackendBaseUrl(
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL
);

export const VERIFY_URL = `${API_BASE_URL}/api/verify`;
export const HEALTH_URL = `${API_BASE_URL}/health`;
export const NEWS_SOURCES_URL = `${API_BASE_URL}/news/sources`;
export const NEWS_FEED_URL = `${API_BASE_URL}/news/feed`;
export const NEWS_CROSS_CHECK_URL = `${API_BASE_URL}/news/cross-check`;

export function resolveVerifyUrl(endpointUrl?: string): string {
  const baseUrl = normalizeBackendBaseUrl(endpointUrl || API_BASE_URL);
  return `${baseUrl}/api/verify`;
}
