import { DemonLevel, DemonRecord, PlayerStats, User, ChangelogEntry } from '../types';

const TOKEN_KEY = 'gd_demonlist_token';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clearToken: () => localStorage.removeItem(TOKEN_KEY),
};

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = authStorage.getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `HTTP Error ${response.status}`);
  }

  return data;
}

export const api = {
  // Auth
  async register(username: string, passwordPlain: string, country?: string): Promise<{ token: string; user: User }> {
    const res = await fetchWithAuth('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password: passwordPlain, country }),
    });
    if (res.token) authStorage.setToken(res.token);
    return res;
  },

  async login(username: string, passwordPlain: string): Promise<{ token: string; user: User }> {
    const res = await fetchWithAuth('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password: passwordPlain }),
    });
    if (res.token) authStorage.setToken(res.token);
    return res;
  },

  async getMe(): Promise<User | null> {
    const token = authStorage.getToken();
    if (!token) return null;
    try {
      return await fetchWithAuth('/api/auth/me');
    } catch {
      authStorage.clearToken();
      return null;
    }
  },

  async updateProfile(updates: { country?: string; bio?: string; youtubeUrl?: string; twitchUrl?: string }): Promise<User> {
    return fetchWithAuth('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  async claimAdmin(code: string): Promise<{ success: boolean; message: string; user: User }> {
    return fetchWithAuth('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  // Levels
  async getLevels(): Promise<DemonLevel[]> {
    return fetchWithAuth('/api/levels');
  },

  async getLevel(id: string): Promise<DemonLevel> {
    return fetchWithAuth(`/api/levels/${encodeURIComponent(id)}`);
  },

  async createLevel(levelData: Partial<DemonLevel>): Promise<DemonLevel> {
    return fetchWithAuth('/api/levels', {
      method: 'POST',
      body: JSON.stringify(levelData),
    });
  },

  async updateLevel(id: string, levelData: Partial<DemonLevel>): Promise<DemonLevel> {
    return fetchWithAuth(`/api/levels/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(levelData),
    });
  },

  async deleteLevel(id: string): Promise<{ success: boolean }> {
    return fetchWithAuth(`/api/levels/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Leaderboards
  async getLeaderboard(): Promise<PlayerStats[]> {
    return fetchWithAuth('/api/leaderboard');
  },

  // Changelog
  async getChangelog(): Promise<ChangelogEntry[]> {
    return fetchWithAuth('/api/changelog');
  },

  async getPlayerProfile(username: string): Promise<PlayerStats> {
    return fetchWithAuth(`/api/players/${encodeURIComponent(username)}`);
  },

  // Records
  async submitRecord(data: {
    levelId: string;
    percentage: number;
    videoUrl: string;
    rawFootageUrl?: string;
  }): Promise<DemonRecord> {
    return fetchWithAuth('/api/records', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getMyRecords(): Promise<DemonRecord[]> {
    return fetchWithAuth('/api/records/my');
  },

  // Admin
  async getAdminRecords(status?: 'approved' | 'pending' | 'rejected'): Promise<DemonRecord[]> {
    const query = status ? `?status=${status}` : '';
    return fetchWithAuth(`/api/admin/records${query}`);
  },

  async reviewRecord(recordId: string, status: 'approved' | 'rejected', rejectReason?: string): Promise<DemonRecord> {
    return fetchWithAuth(`/api/admin/records/${encodeURIComponent(recordId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, rejectReason }),
    });
  },

  async getAdminUsers(): Promise<User[]> {
    return fetchWithAuth('/api/admin/users');
  },

  async updateUserRole(userId: string, role: 'admin' | 'moderator' | 'player'): Promise<{ id: string; username: string; role: string }> {
    return fetchWithAuth(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  },

  async exportDatabase(): Promise<any> {
    return fetchWithAuth('/api/admin/export');
  },

  async importDatabase(data: any): Promise<{ success: boolean; message: string; stats: any }> {
    return fetchWithAuth('/api/admin/import', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
