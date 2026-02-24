/**
 * API Client for ClaudeFlow Backend
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface ApiError {
  detail: string;
  status: number;
}

class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.accessToken) {
      (headers as Record<string, string>)['Authorization'] =
        `Bearer ${this.accessToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error: ApiError = {
        detail: 'Unknown error',
        status: response.status,
      };

      try {
        const data = await response.json();
        error.detail = data.detail || data.message || 'Unknown error';
      } catch {
        error.detail = response.statusText;
      }

      throw error;
    }

    return response.json();
  }

  // Auth endpoints
  async login(provider: 'google' | 'github'): Promise<{ url: string }> {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    });
  }

  async getMe(): Promise<{
    id: string;
    email: string;
    display_name: string | null;
    avatar_url: string | null;
    provider: string;
    created_at: string;
    updated_at: string;
  }> {
    return this.request('/api/auth/me');
  }

  async updateProfile(data: {
    display_name?: string;
    avatar_url?: string;
  }): Promise<{
    id: string;
    email: string;
    display_name: string | null;
    avatar_url: string | null;
    provider: string;
    created_at: string;
    updated_at: string;
  }> {
    return this.request('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async logout(): Promise<{ success: boolean }> {
    return this.request('/api/auth/logout', {
      method: 'POST',
    });
  }

  async refreshToken(refreshToken: string): Promise<{
    access_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
  }> {
    return this.request('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);

// Generic REST API methods
export const api = {
  get: <T>(endpoint: string): Promise<T> => {
    return apiClient['request']<T>(endpoint);
  },

  post: <T>(endpoint: string, body?: unknown): Promise<T> => {
    return apiClient['request']<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  },

  patch: <T>(endpoint: string, body?: unknown): Promise<T> => {
    return apiClient['request']<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  },

  delete: <T>(endpoint: string): Promise<T> => {
    return apiClient['request']<T>(endpoint, {
      method: 'DELETE',
    });
  },

  setAccessToken: (token: string | null) => {
    apiClient.setAccessToken(token);
  },
};

export type { ApiError };
