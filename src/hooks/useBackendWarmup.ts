import { useEffect } from 'react';
import {
  HEALTH_URL,
  NEWS_FEED_URL,
  NEWS_SOURCES_URL,
  normalizeBackendBaseUrl,
} from '../config/apiConfig';

/**
 * Fires parallel non-blocking GET warm-up requests on app load so the
 * FastAPI backend and Indian newspaper RSS routes are ready before first use.
 */
export function useBackendWarmup(enabled: boolean, endpointUrl?: string): void {
  useEffect(() => {
    if (!enabled) return;

    const baseUrl = normalizeBackendBaseUrl(endpointUrl);
    const urls = endpointUrl
      ? [`${baseUrl}/health`, `${baseUrl}/news/sources`, `${baseUrl}/news/feed`]
      : [HEALTH_URL, NEWS_SOURCES_URL, NEWS_FEED_URL];

    const controller = new AbortController();

    void Promise.allSettled(
      urls.map((url) =>
        fetch(url, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        })
      )
    );

    return () => controller.abort();
  }, [enabled, endpointUrl]);
}
