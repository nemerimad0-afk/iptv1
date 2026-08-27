import { 
  AdminAuth, 
  DashboardStats, 
  Channel, 
  Category, 
  PlaylistPackage, 
  SubscriberUser, 
  ActiveConnection, 
  MonitoringLog, 
  NotificationItem, 
  AdminLog, 
  ServerSettings,
  SubscriberSession,
  ImportPreviewResponse,
  BatchImportRequest,
  BatchImportResult
} from '../types';

const API_BASE = '/api';

export const api = {
  // --- Admin Auth ---
  async loginAdmin(username: string, password: string): Promise<{ success: boolean; token: string; admin: AdminAuth }> {
    const res = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'فشل تسجيل الدخول' }));
      throw new Error(err.error || 'فشل تسجيل الدخول');
    }
    return res.json();
  },

  async changeAdminPassword(currentPassword: string, newPassword: string) {
    const res = await fetch(`${API_BASE}/admin/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'فشل تغيير كلمة المرور');
    }
    return res.json();
  },

  async getDashboardStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/admin/stats`);
    if (!res.ok) throw new Error('فشل جلب إحصائيات النظام');
    return res.json();
  },

  // --- Channels ---
  async getChannels(): Promise<Channel[]> {
    const res = await fetch(`${API_BASE}/channels`);
    if (!res.ok) throw new Error('فشل جلب قائمة القنوات');
    return res.json();
  },

  async createChannel(data: Partial<Channel>): Promise<Channel> {
    const res = await fetch(`${API_BASE}/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'فشل إضافة القناة');
    }
    return res.json();
  },

  async updateChannel(id: string, data: Partial<Channel>): Promise<Channel> {
    const res = await fetch(`${API_BASE}/channels/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'فشل تعديل القناة');
    }
    return res.json();
  },

  async deleteChannel(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/channels/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('فشل حذف القناة');
    return true;
  },

  async deleteChannelsBatch(ids: string[]): Promise<{ success: boolean; count: number }> {
    const res = await fetch(`${API_BASE}/channels/delete-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids })
    });
    if (!res.ok) throw new Error('فشل الحذف الجماعي للقنوات');
    return res.json();
  },

  async clearAllChannels(): Promise<{ success: boolean; count: number }> {
    const res = await fetch(`${API_BASE}/channels/clear-all`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('فشل حذف جميع القنوات');
    return res.json();
  },

  // --- Database Backup, Restore & Client-Sync ---
  async exportDatabase(): Promise<any> {
    const res = await fetch(`${API_BASE}/database/export`);
    if (!res.ok) throw new Error('فشل تصدير نسخة احتياطية من قاعدة البيانات');
    return res.json();
  },

  async importDatabase(databaseJson: any): Promise<{ success: boolean; message: string; channelsCount?: number }> {
    const res = await fetch(`${API_BASE}/database/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(databaseJson)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'فشل استعادة النسخة الاحتياطية' }));
      throw new Error(err.error || 'فشل استعادة النسخة الاحتياطية');
    }
    return res.json();
  },

  async importFullDatabase(databaseJson: any): Promise<{ success: boolean; message: string; channelsCount?: number }> {
    return this.importDatabase(databaseJson);
  },

  async syncDatabase(payload: any): Promise<{ success: boolean; syncedChannels: number; syncedCategories: number; totalChannels: number }> {
    const res = await fetch(`${API_BASE}/database/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('فشل المزامنة مع السيرفر');
    return res.json();
  },

  async toggleChannel(id: string): Promise<Channel> {
    const res = await fetch(`${API_BASE}/channels/${id}/toggle`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('فشل تغيير حالة القناة');
    return res.json();
  },

  async checkChannel(id: string): Promise<{ result: any; channel: Channel }> {
    const res = await fetch(`${API_BASE}/channels/${id}/check`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('فشل فحص القناة');
    return res.json();
  },

  async checkAllChannels(): Promise<{ onlineCount: number; offlineCount: number; errorCount: number; total: number }> {
    const res = await fetch(`${API_BASE}/channels/check-all`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('فشل فحص القنوات');
    return res.json();
  },

  async checkAllStreams(): Promise<{ onlineCount: number; offlineCount: number; errorCount: number; total: number }> {
    return this.checkAllChannels();
  },

  // --- External IPTV Server Import (M3U & Xtream) ---
  async previewM3UImport(payload: { url?: string; m3u_text?: string }): Promise<ImportPreviewResponse> {
    const res = await fetch(`${API_BASE}/import/preview-m3u`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'فشل تحميل ملف أو رابط M3U' }));
      throw new Error(err.error || 'فشل تحميل وتحليل رابط M3U');
    }
    return res.json();
  },

  async previewXtreamImport(payload: { host: string; username: string; password: string }): Promise<ImportPreviewResponse> {
    const res = await fetch(`${API_BASE}/import/preview-xtream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'فشل الاتصال بسيرفر إكستريم' }));
      throw new Error(err.error || 'فشل الاتصال بسيرفر إكستريم كودز');
    }
    return res.json();
  },

  async batchImportChannels(payload: BatchImportRequest): Promise<BatchImportResult> {
    const res = await fetch(`${API_BASE}/import/batch-add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'فشل استيراد القنوات' }));
      throw new Error(err.error || 'فشل استيراد القنوات المحددة');
    }
    return res.json();
  },

  // --- Categories ---
  async getCategories(): Promise<Category[]> {
    const res = await fetch(`${API_BASE}/categories`);
    if (!res.ok) throw new Error('فشل جلب التصنيفات');
    return res.json();
  },

  async createCategory(data: Partial<Category>): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('فشل إضافة التصنيف');
    return res.json();
  },

  async updateCategory(id: string, data: Partial<Category>): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('فشل تعديل التصنيف');
    return res.json();
  },

  async deleteCategory(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/categories/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('فشل حذف التصنيف');
    return true;
  },

  // --- Playlists ---
  async getPlaylists(): Promise<PlaylistPackage[]> {
    const res = await fetch(`${API_BASE}/playlists`);
    if (!res.ok) throw new Error('فشل جلب الباقات');
    return res.json();
  },

  async createPlaylist(data: Partial<PlaylistPackage>): Promise<PlaylistPackage> {
    const res = await fetch(`${API_BASE}/playlists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('فشل إنشاء الباقة');
    return res.json();
  },

  async updatePlaylist(id: string, data: Partial<PlaylistPackage>): Promise<PlaylistPackage> {
    const res = await fetch(`${API_BASE}/playlists/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('فشل تعديل الباقة');
    return res.json();
  },

  async deletePlaylist(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/playlists/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('فشل حذف الباقة');
    return true;
  },

  // --- Users / Subscribers ---
  async getUsers(): Promise<SubscriberUser[]> {
    const res = await fetch(`${API_BASE}/users`);
    if (!res.ok) throw new Error('فشل جلب المستخدمين');
    return res.json();
  },

  async createUser(data: any): Promise<SubscriberUser> {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'فشل إنشاء المستخدم');
    }
    return res.json();
  },

  async updateUser(id: string, data: Partial<SubscriberUser>): Promise<SubscriberUser> {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('فشل تعديل بيانات المستخدم');
    return res.json();
  },

  async deleteUser(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('فشل حذف المستخدم');
    return true;
  },

  async renewUser(id: string, days: number): Promise<SubscriberUser> {
    const res = await fetch(`${API_BASE}/users/${id}/renew`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ days })
    });
    if (!res.ok) throw new Error('فشل تجديد الاشتراك');
    return res.json();
  },

  async toggleUserStatus(id: string): Promise<SubscriberUser> {
    const res = await fetch(`${API_BASE}/users/${id}/toggle-status`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('فشل تغيير حالة الحساب');
    return res.json();
  },

  // --- Active Connections ---
  async getConnections(): Promise<ActiveConnection[]> {
    const res = await fetch(`${API_BASE}/connections`);
    if (!res.ok) throw new Error('فشل جلب الاتصالات الحية');
    return res.json();
  },

  async killConnection(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/connections/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('فشل قطع الاتصال');
    return true;
  },

  // --- Monitoring Logs ---
  async getMonitoringLogs(limit = 100): Promise<MonitoringLog[]> {
    const res = await fetch(`${API_BASE}/monitoring/logs?limit=${limit}`);
    if (!res.ok) throw new Error('فشل جلب سجلات المراقبة');
    return res.json();
  },

  async getStreamLogs(limit = 100): Promise<MonitoringLog[]> {
    return this.getMonitoringLogs(limit);
  },

  // --- Notifications ---
  async getNotifications(): Promise<NotificationItem[]> {
    const res = await fetch(`${API_BASE}/notifications`);
    if (!res.ok) throw new Error('فشل جلب الإشعارات');
    return res.json();
  },

  async markNotificationRead(id: string) {
    await fetch(`${API_BASE}/notifications/${id}/read`, { method: 'PUT' });
  },

  async markAllNotificationsRead() {
    await fetch(`${API_BASE}/notifications/read-all`, { method: 'POST' });
  },

  async clearNotifications() {
    await fetch(`${API_BASE}/notifications`, { method: 'DELETE' });
  },

  // --- Admin Logs ---
  async getAdminLogs(): Promise<AdminLog[]> {
    const res = await fetch(`${API_BASE}/admin-logs`);
    if (!res.ok) throw new Error('فشل جلب سجل العمليات');
    return res.json();
  },

  // --- Settings ---
  async getSettings(): Promise<ServerSettings> {
    const res = await fetch(`${API_BASE}/settings`);
    if (!res.ok) throw new Error('فشل جلب إعدادات السيرفر');
    return res.json();
  },

  async updateSettings(data: Partial<ServerSettings>): Promise<ServerSettings> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('فشل حفظ الإعدادات');
    return res.json();
  },

  // --- Subscriber Self-Service Login & Management ---
  async loginSubscriber(username: string, password: string): Promise<SubscriberSession> {
    const res = await fetch(`${API_BASE}/subscriber/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'بيانات الدخول غير صحيحة');
    }
    return res.json();
  },

  async changeSubscriberPassword(username: string, current_password: string, new_password: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/subscriber/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, current_password, new_password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'فشل تغيير كلمة المرور');
    }
    return res.json();
  },

  async resetSubscriberConnections(username: string, password: string): Promise<{ success: boolean; closed_count: number }> {
    const res = await fetch(`${API_BASE}/subscriber/reset-connections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'فشل تحرير الاتصالات');
    }
    return res.json();
  }
};
