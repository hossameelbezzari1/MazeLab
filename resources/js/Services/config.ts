const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
const rawWsBase = (import.meta.env.VITE_WS_BASE_URL as string | undefined)?.trim();
const apiPort = (import.meta.env.VITE_API_PORT as string | undefined)?.trim() || '8000';

function isDynamicSetting(value: string | undefined): boolean {
  return !value || value.toLowerCase() === 'auto';
}

export function getApiBaseUrl(): string {
  if (!isDynamicSetting(rawApiBase)) {
    return rawApiBase!.replace(/\/$/, '');
  }

  // In Vite dev server, use same-origin relative URLs so the Vite proxy
  // forwards /api to FastAPI for any host IP (localhost, 127.0.0.1, LAN IP).
  if (import.meta.env.DEV) {
    return '';
  }

  // Outside dev server (preview / production build), dynamically match the current host IP/hostname.
  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:${apiPort}`;
  }

  return `http://127.0.0.1:${apiPort}`;
}

export function getWsBaseUrl(): string {
  if (!isDynamicSetting(rawWsBase)) {
    return rawWsBase!.replace(/\/$/, '');
  }

  if (typeof window !== 'undefined') {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    if (import.meta.env.DEV) {
      return `${wsProtocol}//${window.location.host}`;
    }
    return `${wsProtocol}//${window.location.hostname}:${apiPort}`;
  }

  return `ws://127.0.0.1:${apiPort}`;
}

export const API_BASE_URL = getApiBaseUrl();
export const WS_BASE_URL = getWsBaseUrl();
