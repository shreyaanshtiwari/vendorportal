import { supabase } from './supabase';

// Resolve API URL dynamically:
// - In browser (client-side): use relative '/api' so Next.js rewrites proxy same-origin requests
// - On server (SSR): use BACKEND_URL or fallback to production backend
const getBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    return '/api';
  }
  const backend = process.env.BACKEND_URL || 
    (process.env.NODE_ENV === 'production' 
      ? 'https://swaddesh.onrender.com' 
      : 'http://127.0.0.1:8080');
  return backend.endsWith('/api') ? backend : `${backend}/api`;
};

const TRANSIENT_WAKEUP_STATUSES = new Set([429, 502, 503, 504, 520, 521, 522, 523, 524]);
const WAKEUP_RETRY_DELAYS_MS = [2000, 3500, 5000, 6500, 8500, 10000, 10000];
const inFlightGetRequests = new Map<string, Promise<any>>();

function notifyColdStart() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('server-cold-starting'));
  }
}

function notifyServerAwake() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('server-awake'));
  }
}

function sleepWithAbort(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function executeFetchWithWakeup(
  url: string,
  options: RequestInit,
  headers: Record<string, string>,
  isSafeRead: boolean,
  endpoint: string,
) {
  const maxAttempts = isSafeRead ? WAKEUP_RETRY_DELAYS_MS.length + 1 : 1;
  let wokeDuringCall = false;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    let coldStartTimer: ReturnType<typeof setTimeout> | null = null;

    if (typeof window !== 'undefined') {
      coldStartTimer = setTimeout(() => {
        wokeDuringCall = true;
        notifyColdStart();
      }, 3000);
    }

    const forwardAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) {
        clearTimeout(timeoutId);
        if (coldStartTimer) clearTimeout(coldStartTimer);
        throw new DOMException('Aborted', 'AbortError');
      }
      options.signal.addEventListener('abort', forwardAbort, { once: true });
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      if (coldStartTimer) clearTimeout(coldStartTimer);
      options.signal?.removeEventListener('abort', forwardAbort);

      if (TRANSIENT_WAKEUP_STATUSES.has(response.status)) {
        wokeDuringCall = true;
        notifyColdStart();

        if (isSafeRead && attempt < maxAttempts - 1) {
          const retryAfterRaw = response.headers.get('Retry-After');
          const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
          const baseDelay = WAKEUP_RETRY_DELAYS_MS[attempt] ?? 8000;
          const delayMs =
            Number.isFinite(retryAfterSec) && retryAfterSec > 0
              ? Math.min(10000, Math.max(1500, retryAfterSec * 1000))
              : baseDelay + Math.round(Math.random() * 600);
          await sleepWithAbort(delayMs, options.signal);
          continue;
        }

        throw new Error(
          'Cloud server is waking up from idle mode. Data will appear automatically once connected.',
        );
      }

      if (wokeDuringCall) {
        notifyServerAwake();
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error || errorData.message || `Request failed (${response.status})`;
        throw new Error(errorMsg);
      }

      if (response.status === 204) {
        return null;
      }

      return await response.json();
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (coldStartTimer) clearTimeout(coldStartTimer);
      options.signal?.removeEventListener('abort', forwardAbort);

      if (options.signal?.aborted) {
        throw err;
      }

      const isTransientNetworkOrTimeout =
        err?.name === 'AbortError' || err instanceof TypeError;

      if (isTransientNetworkOrTimeout) {
        wokeDuringCall = true;
        notifyColdStart();
        if (isSafeRead && attempt < maxAttempts - 1) {
          const baseDelay = WAKEUP_RETRY_DELAYS_MS[attempt] ?? 8000;
          await sleepWithAbort(baseDelay + Math.round(Math.random() * 500), options.signal);
          continue;
        }
        throw new Error(
          'Cloud server is waking up from idle mode. Please wait a few seconds and retry.',
        );
      }

      console.error(`[API Error] ${endpoint}:`, err);
      throw err;
    }
  }
}

/**
 * Fetch wrapper for connecting to the backend API.
 * Uses relative '/api' in the browser to route through Next.js reverse proxy.
 * Automatically deduplicates concurrent GET requests and retries seamlessly while
 * Render wakes up from idle spindown (so cards remain in loading skeletons).
 */
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const baseUrl = getBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const isSafeRead = (method === 'GET' || method === 'HEAD') && !options.body;

  // Retrieve fresh session token (with localStorage fallback) and vendor ID
  let token: string | null = null;
  let vendorId: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        token = session.access_token;
        localStorage.setItem('vendor_token', token);
      }
    } catch {}
    if (!token) {
      token = localStorage.getItem('vendor_token');
    }
    vendorId = localStorage.getItem('swaddesh_vendor_id');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(vendorId ? { 'X-Vendor-Id': vendorId } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  if (isSafeRead && !options.signal && typeof window !== 'undefined') {
    const dedupeKey = `${method}:${url}:${headers.Authorization || ''}:${headers['X-Vendor-Id'] || ''}`;
    const existing = inFlightGetRequests.get(dedupeKey);
    if (existing) {
      return existing;
    }
    const promise = executeFetchWithWakeup(url, options, headers, true, endpoint).finally(() => {
      inFlightGetRequests.delete(dedupeKey);
    });
    inFlightGetRequests.set(dedupeKey, promise);
    return promise;
  }

  return executeFetchWithWakeup(url, options, headers, isSafeRead, endpoint);
}
