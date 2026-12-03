function resolveApiBase(): string {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      return '';
    }
    if (host.includes('-dev.') || host.startsWith('dev.') || host.includes('everybazaar-dev')) {
      return 'https://everybazaar-api-dev.everything-local.workers.dev';
    }
    if (host.includes('-staging.') || host.startsWith('staging.') || host.includes('everybazaar-staging') || host.includes('everybazar-staging')) {
      return 'https://everybazaar-api-staging.everything-local.workers.dev';
    }
    // Production default for all EveryBazaar / Cloudflare worker web domains
    return 'https://everything-local-api.everything-local.workers.dev';
  }
  return 'https://everything-local-api.everything-local.workers.dev';
}

const API_BASE = resolveApiBase();
const BASE_URL = `${API_BASE}/api`;
export const API_BASE_URL = BASE_URL;

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('el_token');
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, data.error || data.message || 'Request failed', data);
  }

  return data as T;
}

export function formatPaise(paise: number | null | undefined): string {
  if (typeof paise !== 'number' || !Number.isFinite(paise) || Number.isNaN(paise) || paise < 0) {
    return '₹--';
  }
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(rupees);
}
