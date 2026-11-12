export interface SafeFetchResult<T = any> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

/**
 * Fetches JSON with cache disabled and guaranteed structured error handling
 * so Promise.allSettled / sequential calls never swallow 4xx/5xx or non-JSON failures silently.
 */
export async function fetchJsonSafe<T = any>(
  url: string,
  init?: RequestInit
): Promise<SafeFetchResult<T>> {
  try {
    const res = await fetch(url, { cache: 'no-store', ...init });
    let parsed: any = null;
    try {
      parsed = await res.json();
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: parsed,
        error: parsed?.error || parsed?.message || `HTTP ${res.status}`,
      };
    }

    if (parsed && typeof parsed === 'object' && parsed.success === false) {
      return {
        ok: false,
        status: res.status,
        data: parsed,
        error: parsed.error || parsed.message || 'Request failed.',
      };
    }

    return { ok: true, status: res.status, data: parsed };
  } catch (err: unknown) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network connection error',
    };
  }
}
