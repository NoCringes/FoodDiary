import type {
  AddEntryInput,
  CalculateRequest,
  CalculateResponse,
  DailyStats,
  FoodEntry,
  LoginResponse,
  MacroBalance,
  MessageResponse,
  NutritionNorm,
  ProductSearchResponse,
  Profile,
  ProfileInput,
} from '../types/api';

const DEFAULT_API_URL =
  import.meta.env.VITE_API_URL || 'https://fooddiary-karasenko-daniil.msk1.amvera.tech/api';

const API_URL_STORAGE_KEY = 'fooddiary_api_url';
const TOKEN_STORAGE_KEY = 'fooddiary_token';
const EMAIL_STORAGE_KEY = 'fooddiary_email';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getApiBaseUrl(): string {
  const custom = localStorage.getItem(API_URL_STORAGE_KEY);
  const url = (custom && custom.trim()) || DEFAULT_API_URL;
  return url.replace(/\/+$/, '');
}

export function setApiBaseUrl(url: string): void {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === DEFAULT_API_URL.replace(/\/+$/, '')) {
    localStorage.removeItem(API_URL_STORAGE_KEY);
  } else {
    localStorage.setItem(API_URL_STORAGE_KEY, trimmed);
  }
}

export function getStoredAuth(): { token: string | null; email: string | null } {
  return {
    token: localStorage.getItem(TOKEN_STORAGE_KEY),
    email: localStorage.getItem(EMAIL_STORAGE_KEY),
  };
}

export function saveStoredAuth(token: string, email: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(EMAIL_STORAGE_KEY, email);
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(EMAIL_STORAGE_KEY);
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function extractErrorMessage(response: Response): Promise<string> {
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();

  if (!text) {
    return `Ошибка сервера (код ${response.status})`;
  }

  if (contentType.includes('application/json') || text.startsWith('{')) {
    try {
      const json = JSON.parse(text) as {
        message?: string;
        title?: string;
        errors?: Record<string, string[]>;
      };

      if (json.errors) {
        const firstMessages = Object.values(json.errors).flat();
        if (firstMessages.length > 0) {
          return firstMessages.join(' ');
        }
      }

      if (json.message) return json.message;
      if (json.title) return json.title;
    } catch {
      // Fallback to raw text below
    }
  }

  return text;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = true,
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (requiresAuth) {
    const { token } = getStoredAuth();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Не удалось подключиться к серверу. Проверьте интернет или адрес API.',
      0,
    );
  }

  if (response.status === 401 && requiresAuth) {
    unauthorizedHandler?.();
    throw new ApiError('Сессия истекла. Войдите снова.', 401);
  }

  if (!response.ok) {
    const message = await extractErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export const authApi = {
  register: (email: string, password: string) =>
    request<MessageResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false,
    ),

  login: (email: string, password: string) =>
    request<LoginResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false,
    ),
};

export const profileApi = {
  get: () => request<Profile>('/profile'),
  create: (data: ProfileInput) =>
    request<Profile>('/profile', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (data: ProfileInput) =>
    request<Profile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: () =>
    request<void>('/profile', {
      method: 'DELETE',
    }),
  getNorm: () => request<NutritionNorm>('/analytics/norm'),
};

export const productsApi = {
  search: (query: string, forceRefresh = false) =>
    request<ProductSearchResponse>(
      `/products/search?query=${encodeURIComponent(query)}&forceRefresh=${forceRefresh}`,
    ),
};

export const calculatorApi = {
  calculatePortion: (data: CalculateRequest) =>
    request<CalculateResponse>(
      '/calculator/portion',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      false,
    ),
};

export const diaryApi = {
  getByDate: (date: string) =>
    request<FoodEntry[]>(`/diary?date=${encodeURIComponent(date)}`),
  add: (data: AddEntryInput) =>
    request<FoodEntry>('/diary', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: AddEntryInput) =>
    request<FoodEntry>(`/diary/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  remove: (id: number) =>
    request<void>(`/diary/${id}`, {
      method: 'DELETE',
    }),
};

export const analyticsApi = {
  getCalories: (from: string, to: string) =>
    request<DailyStats[]>(
      `/analytics/calories?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    ),
  getMacros: (from: string, to: string) =>
    request<MacroBalance>(
      `/analytics/macros?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    ),
};
