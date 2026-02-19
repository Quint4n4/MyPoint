const BASE = '/api';

type GetAccessToken = () => string | null;
type OnRefreshSuccess = (access: string) => void;
type OnLogout = () => void;

let getAccessToken: GetAccessToken = () => null;
let onRefreshSuccess: OnRefreshSuccess = () => {};
let onLogout: OnLogout = () => {};

export function setAuthCallbacks(
  get: GetAccessToken,
  onRefresh: OnRefreshSuccess,
  logout: OnLogout
) {
  getAccessToken = get;
  onRefreshSuccess = onRefresh;
  onLogout = logout;
}

async function doFetch(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<Response> {
  const { skipAuth, ...fetchOptions } = options;
  const url = path.startsWith('http') ? path : `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(fetchOptions.headers);

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return fetch(url, {
    ...fetchOptions,
    credentials: 'include',
    headers,
  });
}

export async function request(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<Response> {
  const isRefresh = path.includes('/auth/refresh');
  let res = await doFetch(path, options);

  if (res.status === 401 && !isRefresh && !path.includes('/auth/login') && !path.includes('/auth/register')) {
    const refreshRes = await doFetch('/auth/refresh/', {
      method: 'POST',
      skipAuth: true,
    });

    if (refreshRes.ok) {
      const data = await refreshRes.json();
      const newAccess = data.access;
      if (newAccess) {
        onRefreshSuccess(newAccess);
        res = await doFetch(path, options);
      } else {
        onLogout();
        return res;
      }
    } else {
      onLogout();
      return res;
    }
  }

  return res;
}

export async function apiGet(path: string, options?: RequestInit) {
  return request(path, { ...options, method: 'GET' });
}

export async function apiPost(path: string, body?: unknown, options?: RequestInit) {
  return request(path, {
    ...options,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function apiPatch(path: string, body?: unknown, options?: RequestInit) {
  return request(path, {
    ...options,
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function apiPut(path: string, body?: unknown, options?: RequestInit) {
  return request(path, {
    ...options,
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export async function apiDelete(path: string, options?: RequestInit) {
  return request(path, { ...options, method: 'DELETE' });
}

export async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string; detail?: string }).error ?? (err as { detail?: string }).detail ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}
