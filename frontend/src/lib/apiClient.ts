const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '');
const API_BASE = rawApiBase !== undefined ? rawApiBase : 'http://localhost:8000';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function executeFetch(baseUrl: string, path: string, init?: RequestInit): Promise<Response> {
  const url = path.startsWith('http') ? path : `${baseUrl}${path}`;
  return fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response | null = null;
  try {
    res = await executeFetch(API_BASE, path, init);
  } catch {
    // If localhost failed on Windows IPv6/IPv4 mismatch, retry with 127.0.0.1 or relative path
    if (API_BASE.includes('localhost')) {
      const fallbackBase = API_BASE.replace('localhost', '127.0.0.1');
      try {
        res = await executeFetch(fallbackBase, path, init);
      } catch {
        /* Fallback failed too */
      }
    } else if (API_BASE.includes('127.0.0.1')) {
      const fallbackBase = API_BASE.replace('127.0.0.1', 'localhost');
      try {
        res = await executeFetch(fallbackBase, path, init);
      } catch {
        /* Fallback failed too */
      }
    }
  }

  if (!res) {
    const targetHint = API_BASE || 'http://localhost:8000';
    throw new ApiError(0, `Could not reach the InterviewIQ backend. Is the server running on ${targetHint}?`);
  }

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body?.detail ? (typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)) : detail;
    } catch {
      /* body wasn't JSON */
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
};

export function wsUrl(path: string): string {
  if (import.meta.env.VITE_WS_BASE_URL) {
    return `${(import.meta.env.VITE_WS_BASE_URL as string).replace(/\/+$/, '')}${path}`;
  }
  if (API_BASE && API_BASE.startsWith('http')) {
    return `${API_BASE.replace(/^http/, 'ws')}${path}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${path}`;
}
