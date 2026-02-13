import { createApp } from '@shopify/app-bridge';
import { authenticatedFetch } from '@shopify/app-bridge-utils';

const getShopParam = () => {
  try {
    return new URL(window.location.href).searchParams.get('shop') || '';
  } catch {
    return '';
  }
};

export const getAppBridge = () => {
  if (typeof window === 'undefined') return null;
  const existing = (window as any).__APP_BRIDGE_APP__;
  if (existing) return existing;

  try {
    const host = new URL(window.location.href).searchParams.get('host') || '';
    const apiKey =
      (window as any).__SHOPIFY_API_KEY__ ||
      (import.meta as any).env?.VITE_SHOPIFY_API_KEY ||
      '';

    if (!host || !apiKey) return null;

    const app = createApp({ apiKey, host, forceRedirect: true });
    (window as any).__APP_BRIDGE_APP__ = app;
    return app;
  } catch {
    return null;
  }
};

const withShop = (url: string) => {
  const shop = getShopParam();
  if (!shop) return url;

  const base = new URL(url, window.location.origin);
  if (!base.searchParams.get('shop')) {
    base.searchParams.set('shop', shop);
  }
  return base.toString();
};

export class ApiError extends Error {
  data: any;
  status: number;
  constructor(message: string, status: number, data: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const handleResponse = async (res: Response) => {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await res.text();
    const trimmed = text?.slice(0, 300) || '';
    if (trimmed.toLowerCase().includes('<html')) {
      throw new Error('Authentication required. Please reopen the app in Shopify admin.');
    }
    throw new Error(trimmed || `Request failed with status ${res.status}`);
  }
  const data = await res.json();
  if (!res.ok) {
    throw new ApiError(data?.error || data?.message || `Request failed with status ${res.status}`, res.status, data);
  }
  return data;
};

const request = (method: string, url: string, data?: any) => {
  const app = getAppBridge();
  const fetcher = app ? authenticatedFetch(app) : fetch;

  return fetcher(withShop(url), {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: data ? JSON.stringify(data) : undefined,
  }).then(handleResponse);
};

export const api = {
  get: (url: string) => request('GET', url),
  post: (url: string, data: any) => request('POST', url, data),
  put: (url: string, data: any) => request('PUT', url, data),
  patch: (url: string, data: any) => request('PATCH', url, data),
};
