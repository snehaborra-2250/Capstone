import { CodeItem, DashboardStatsResponse, PublicCodeResponse, User } from '../types/index';

// Token kept exclusively in JS memory (never localStorage or sessionStorage)
let memoryAuthToken: string | null = null;

export function setMemoryAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getMemoryAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'BarCodeX');

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : typeof data?.message === 'string'
        ? data.message
        : `Request failed (${res.status})`;
    throw Object.assign(new Error(message), { status: res.status, data });
  }
  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }) {
    return apiRequest<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  logout() {
    return apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
  },
  me() {
    return apiRequest<{ user: User }>('/api/auth/me');
  },
  updateProfile(payload: { name: string }) {
    return apiRequest<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return apiRequest<{ message: string }>('/api/auth/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

export const codesApi = {
  create(payload: Record<string, unknown>) {
    return apiRequest<{ code: CodeItem }>('/api/codes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  list(params?: {
    category?: string;
    status?: string;
    format?: string;
    search?: string;
    sort?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.status) qs.set('status', params.status);
    if (params?.format) qs.set('format', params.format);
    if (params?.search) qs.set('search', params.search);
    if (params?.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return apiRequest<{ codes: CodeItem[] }>(`/api/codes${query ? `?${query}` : ''}`);
  },
  getById(id: string) {
    return apiRequest<{ code: CodeItem }>(`/api/codes/${encodeURIComponent(id)}`);
  },
  remove(id: string) {
    return apiRequest<{ message: string; id: string }>(`/api/codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  stats() {
    return apiRequest<DashboardStatsResponse>('/api/dashboard/stats');
  },
  uploadImage(file: File) {
    const form = new FormData();
    form.append('image', file);
    return apiRequest<{ imageUrl: string; storage: 'cloudinary' | 'local' }>('/api/upload', {
      method: 'POST',
      body: form,
    });
  },
  async getPublic(publicId: string): Promise<PublicCodeResponse> {
    const res = await fetch(`/api/public/${encodeURIComponent(publicId)}`, {
      headers: { 'X-Requested-With': 'BarCodeX' },
    });
    return (await res.json()) as PublicCodeResponse;
  },
};
