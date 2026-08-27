import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DatabaseSchema, AdminUser, Category, Channel, PlaylistPackage, SubscriberUser, ActiveConnection, MonitoringLog, NotificationItem, AdminLog, ServerConfig } from './types.js';

const DB_FILE = path.join(process.cwd(), 'data', 'iptv_database.json');
const DB_BACKUP_FILE = path.join(process.cwd(), 'data', 'iptv_database.bak.json');
const DB_TEMP_FILE = path.join(process.cwd(), 'data', 'iptv_database.tmp.json');

// Ensure data directory exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function generateToken(length = 24): string {
  return crypto.randomBytes(length).toString('hex');
}

const defaultCategories: Category[] = [
  { id: 'cat_sports', name_ar: 'الرياضة (Sports)', name_en: 'Sports', icon: 'Trophy', color: '#10B981', order: 1, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_news', name_ar: 'الأخبار (News)', name_en: 'News', icon: 'Newspaper', color: '#3B82F6', order: 2, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_movies', name_ar: 'الأفلام والسينما (Movies)', name_en: 'Movies', icon: 'Film', color: '#8B5CF6', order: 3, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_entertainment', name_ar: 'الترفيه والمنوعات (Entertainment)', name_en: 'Entertainment', icon: 'Tv', color: '#EC4899', order: 4, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_kids', name_ar: 'الأطفال والكرتون (Kids)', name_en: 'Kids', icon: 'Smile', color: '#F59E0B', order: 5, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_documentary', name_ar: 'الوثائقيات والعلوم (Documentary)', name_en: 'Documentary', icon: 'Globe', color: '#06B6D4', order: 6, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_music', name_ar: 'الموسيقى والفنون (Music)', name_en: 'Music', icon: 'Music', color: '#EF4444', order: 7, is_active: true, created_at: new Date().toISOString() },
  { id: 'cat_general', name_ar: 'قنوات عامة (General)', name_en: 'General', icon: 'Layers', color: '#6B7280', order: 8, is_active: true, created_at: new Date().toISOString() },
];

const defaultChannels: Channel[] = [
  {
    id: 'ch_bbb_1080',
    name: 'Big Buck Bunny (Blender Open HD)',
    category_id: 'cat_movies',
    country: 'International',
    language: 'English',
    logo_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    stream_type: 'HLS',
    resolution: '1080p FHD',
    order: 1,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 145,
    failure_count: 0,
    success_count: 24,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Legal Open Source Movie Stream (Creative Commons CC-BY 3.0)'
  },
  {
    id: 'ch_sintel_720',
    name: 'Sintel Animation (Open Cinema 720p)',
    category_id: 'cat_movies',
    country: 'International',
    language: 'English',
    logo_url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
    stream_type: 'HLS',
    resolution: '720p HD',
    order: 2,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 180,
    failure_count: 0,
    success_count: 22,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Blender Foundation Open Movie Licensed Demo'
  },
  {
    id: 'ch_tears_4k',
    name: 'Tears of Steel (Sci-Fi 4K HLS)',
    category_id: 'cat_movies',
    country: 'International',
    language: 'English',
    logo_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://content.jwplatform.com/manifests/vM7nH0Kl.m3u8',
    stream_type: 'HLS',
    resolution: '4K UltraHD',
    order: 3,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 210,
    failure_count: 0,
    success_count: 19,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Open Sci-Fi Project HLS 4K Stream'
  },
  {
    id: 'ch_sports_demo',
    name: 'Extreme Sports World (Open Demo)',
    category_id: 'cat_sports',
    country: 'Global',
    language: 'Arabic / English',
    logo_url: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8',
    stream_type: 'HLS',
    resolution: '1080p FHD',
    order: 4,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 132,
    failure_count: 0,
    success_count: 30,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Akamai Live HLS Multi-bitrate Sports Demo'
  },
  {
    id: 'ch_space_news',
    name: 'NASA Science & Space TV (Public)',
    category_id: 'cat_news',
    country: 'USA / Global',
    language: 'English',
    logo_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://ntv1.akamaized.net/hls/live/2014075/NASA-NTV1-HLS/master.m3u8',
    stream_type: 'HLS',
    resolution: '720p HD',
    order: 5,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 165,
    failure_count: 0,
    success_count: 28,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Public Educational Broadcast Stream'
  },
  {
    id: 'ch_nature_doc',
    name: 'Wild Earth Documentary (Creative HD)',
    category_id: 'cat_documentary',
    country: 'International',
    language: 'Arabic / English',
    logo_url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    stream_type: 'HTTP',
    resolution: '1080p FHD',
    order: 6,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 95,
    failure_count: 0,
    success_count: 25,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Licensed Open Educational Wildlife Stream'
  },
  {
    id: 'ch_kids_toon',
    name: 'Kids Animation Land (Open Cartoons)',
    category_id: 'cat_kids',
    country: 'International',
    language: 'Arabic',
    logo_url: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    stream_type: 'HTTP',
    resolution: '720p HD',
    order: 7,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 110,
    failure_count: 0,
    success_count: 20,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Open Blender Animation Suite for Kids'
  },
  {
    id: 'ch_music_live',
    name: 'Sound Waves Music Live (Open Audio)',
    category_id: 'cat_music',
    country: 'International',
    language: 'Music',
    logo_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=120&auto=format&fit=crop&q=80',
    stream_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    stream_type: 'HLS',
    resolution: '1080p FHD',
    order: 8,
    is_active: true,
    status: 'ONLINE',
    last_check: new Date().toISOString(),
    response_time_ms: 150,
    failure_count: 0,
    success_count: 21,
    uptime_percentage: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    notes: 'Open Audio & Visual Experience Stream'
  }
];

const defaultPlaylists: PlaylistPackage[] = [
  {
    id: 'pl_all_channels',
    name: 'الباقة الشاملة VIP (All Channels Access)',
    description: 'باقة تضم كافة القنوات المصرح بها في كافة التصنيفات بجودة عالية.',
    channel_ids: ['ch_bbb_1080', 'ch_sintel_720', 'ch_tears_4k', 'ch_sports_demo', 'ch_space_news', 'ch_nature_doc', 'ch_kids_toon', 'ch_music_live'],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'pl_movies_doc',
    name: 'باقة السينما والوثائقيات (Cinema & Doc)',
    description: 'باقة مخصصة لعشاق الأفلام والوثائقيات والعلوم.',
    channel_ids: ['ch_bbb_1080', 'ch_sintel_720', 'ch_tears_4k', 'ch_space_news', 'ch_nature_doc'],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'pl_family',
    name: 'باقة العائلة والأطفال (Family Pack)',
    description: 'باقة آمنة ومناسبة للعائلة تشمل قنوات الأطفال والأخبار والترفيه.',
    channel_ids: ['ch_kids_toon', 'ch_space_news', 'ch_nature_doc', 'ch_music_live', 'ch_bbb_1080'],
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

const now = new Date();
const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
const in60Days = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
const expired5DaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

const defaultUsers: SubscriberUser[] = [
  {
    id: 'usr_premium_01',
    username: 'user123',
    password: 'password123',
    status: 'active',
    start_date: now.toISOString(),
    expire_date: in30Days.toISOString(),
    allowed_devices: 2,
    allowed_category_ids: [],
    allowed_channel_ids: ['ch_bbb_1080', 'ch_sintel_720', 'ch_tears_4k', 'ch_sports_demo', 'ch_space_news', 'ch_nature_doc', 'ch_kids_toon', 'ch_music_live'],
    allowed_playlist_ids: ['pl_all_channels'],
    notes: 'اشتراك شهري VIP مع جهازين متزامنين',
    created_by: 'admin',
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    last_activity: now.toISOString()
  },
  {
    id: 'usr_family_02',
    username: 'ahmed_family',
    password: 'ahmed@iptv2026',
    status: 'active',
    start_date: now.toISOString(),
    expire_date: in60Days.toISOString(),
    allowed_devices: 3,
    allowed_category_ids: ['cat_kids', 'cat_documentary', 'cat_news', 'cat_music'],
    allowed_channel_ids: ['ch_kids_toon', 'ch_space_news', 'ch_nature_doc', 'ch_music_live'],
    allowed_playlist_ids: ['pl_family'],
    notes: 'اشتراك عائلي مخصص لـ 3 أجهزة',
    created_by: 'admin',
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    last_activity: new Date(now.getTime() - 3600000).toISOString()
  },
  {
    id: 'usr_expired_03',
    username: 'sami_guest',
    password: 'guestPass99',
    status: 'expired',
    start_date: new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000).toISOString(),
    expire_date: expired5DaysAgo.toISOString(),
    allowed_devices: 1,
    allowed_category_ids: [],
    allowed_channel_ids: [],
    allowed_playlist_ids: ['pl_all_channels'],
    notes: 'حساب تجريبي منتهي الصلاحية يحتاج تجديد',
    created_by: 'admin',
    created_at: new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: now.toISOString(),
    last_activity: expired5DaysAgo.toISOString()
  }
];

const defaultServerConfig: ServerConfig = {
  server_name: 'IPTV Stream Management Core',
  host_url: process.env.APP_URL || 'http://localhost:3000',
  port: 3000,
  admin_path: '/admin',
  hide_admin_on_root: false,
  auto_monitor_enabled: true,
  auto_monitor_interval_sec: 180, // every 3 minutes
  xtream_api_enabled: true,
  max_connections_default: 1,
  admin_contact: 'admin@stream-iptv.internal',
  timezone: 'UTC+3 (Riyadh/Cairo)'
};

const defaultNotifications: NotificationItem[] = [
  {
    id: 'notif_welcome',
    type: 'system',
    title: 'مرحباً بك في منصة إدارة IPTV',
    message: 'تم تهيئة النظام بنجاح مع القنوات ومصادر البث التجريبية المصرحة.',
    read: false,
    created_at: now.toISOString()
  },
  {
    id: 'notif_monitor_init',
    type: 'stream_up',
    title: 'حالة القنوات مستقرة',
    message: 'تم فحص جميع مصادر البث وتعمل بكفاءة بنسبة جاهزية 100%.',
    read: false,
    created_at: now.toISOString()
  }
];

export class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    // 1. Try reading the main database file
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        if (raw && raw.trim().length > 0) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && Array.isArray(parsed.channels)) {
            return parsed;
          }
        }
      }
    } catch (e) {
      console.error('Error reading primary database file:', e);
    }

    // 2. Fallback to backup file if main file is missing or corrupted
    try {
      if (fs.existsSync(DB_BACKUP_FILE)) {
        const raw = fs.readFileSync(DB_BACKUP_FILE, 'utf-8');
        if (raw && raw.trim().length > 0) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && Array.isArray(parsed.channels)) {
            console.log('Restored database from backup file.');
            this.saveData(parsed);
            return parsed;
          }
        }
      }
    } catch (e) {
      console.error('Error reading backup database file:', e);
    }

    // 3. Default Seed
    const initial: DatabaseSchema = {
      admin: {
        id: 'admin_root',
        username: 'admin',
        password_hash: hashPassword('admin123456'),
        role: 'super_admin',
        api_key: 'sk_iptv_admin_' + generateToken(16),
        created_at: new Date().toISOString(),
        last_login: new Date().toISOString()
      },
      categories: defaultCategories,
      channels: defaultChannels,
      playlists: defaultPlaylists,
      users: defaultUsers,
      connections: [],
      monitoring_logs: [],
      notifications: defaultNotifications,
      admin_logs: [
        {
          id: 'log_init',
          admin_user: 'admin',
          action: 'SYSTEM_INITIALIZATION',
          target_type: 'system',
          target_id: 'root',
          details: 'تم تهيئة وتثبيت قاعدة البيانات بنجاح',
          timestamp: new Date().toISOString()
        }
      ],
      server_config: defaultServerConfig
    };

    this.saveData(initial);
    return initial;
  }

  private saveData(data: DatabaseSchema) {
    try {
      const jsonStr = JSON.stringify(data, null, 2);
      
      // Atomic write using temp file and rename
      fs.writeFileSync(DB_TEMP_FILE, jsonStr, 'utf-8');
      fs.renameSync(DB_TEMP_FILE, DB_FILE);

      // Also maintain backup file
      fs.writeFileSync(DB_BACKUP_FILE, jsonStr, 'utf-8');
    } catch (e) {
      console.error('Failed to write database to disk:', e);
    }
  }

  public save() {
    this.saveData(this.data);
  }

  // --- Full Database Backup / Export / Import / Sync ---
  public exportFullDatabase(): DatabaseSchema {
    return JSON.parse(JSON.stringify(this.data));
  }

  public importFullDatabase(imported: Partial<DatabaseSchema>): boolean {
    if (!imported || typeof imported !== 'object') return false;

    if (Array.isArray(imported.channels)) {
      this.data.channels = imported.channels;
    }
    if (Array.isArray(imported.categories)) {
      this.data.categories = imported.categories;
    }
    if (Array.isArray(imported.playlists)) {
      this.data.playlists = imported.playlists;
    }
    if (Array.isArray(imported.users)) {
      this.data.users = imported.users;
    }
    if (imported.server_config) {
      this.data.server_config = { ...this.data.server_config, ...imported.server_config };
    }
    if (imported.admin) {
      this.data.admin = { ...this.data.admin, ...imported.admin };
    }

    this.save();
    return true;
  }

  public syncWithClient(clientData: { 
    channels?: Channel[]; 
    categories?: Category[]; 
    playlists?: PlaylistPackage[]; 
    users?: SubscriberUser[];
    server_config?: Partial<ServerConfig>;
  }): { syncedChannels: number; syncedCategories: number; totalChannels: number } {
    let syncedChannels = 0;
    let syncedCategories = 0;

    // Sync categories
    if (Array.isArray(clientData.categories) && clientData.categories.length > 0) {
      for (const clientCat of clientData.categories) {
        if (!clientCat || !clientCat.id) continue;
        const exists = this.data.categories.some(c => c.id === clientCat.id || c.name_ar === clientCat.name_ar);
        if (!exists) {
          this.data.categories.push(clientCat);
          syncedCategories++;
        }
      }
    }

    // Sync channels
    if (Array.isArray(clientData.channels) && clientData.channels.length > 0) {
      const existingUrls = new Set(this.data.channels.map(c => c.stream_url.trim().toLowerCase()));
      const existingIds = new Set(this.data.channels.map(c => c.id));

      for (const clientCh of clientData.channels) {
        if (!clientCh || !clientCh.name || !clientCh.stream_url) continue;
        const normUrl = clientCh.stream_url.trim().toLowerCase();
        if (!existingUrls.has(normUrl) && !existingIds.has(clientCh.id)) {
          this.data.channels.push(clientCh);
          existingUrls.add(normUrl);
          existingIds.add(clientCh.id);
          syncedChannels++;
        }
      }
    }

    if (syncedChannels > 0 || syncedCategories > 0) {
      this.save();
    }

    return {
      syncedChannels,
      syncedCategories,
      totalChannels: this.data.channels.length
    };
  }

  // --- Admin ---
  public getAdmin(): AdminUser {
    return this.data.admin;
  }

  public updateAdmin(updates: Partial<AdminUser>) {
    this.data.admin = { ...this.data.admin, ...updates };
    this.save();
  }

  public verifyAdminPassword(password: string): boolean {
    return this.data.admin.password_hash === hashPassword(password);
  }

  public setAdminPassword(newPassword: string) {
    this.data.admin.password_hash = hashPassword(newPassword);
    this.save();
  }

  // --- Categories ---
  public getCategories(): Category[] {
    return this.data.categories.sort((a, b) => a.order - b.order);
  }

  public getCategory(id: string): Category | undefined {
    return this.data.categories.find(c => c.id === id);
  }

  public addCategory(cat: Omit<Category, 'id' | 'created_at'>): Category {
    const newCat: Category = {
      ...cat,
      id: 'cat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      created_at: new Date().toISOString()
    };
    this.data.categories.push(newCat);
    this.save();
    return newCat;
  }

  public updateCategory(id: string, updates: Partial<Category>): Category | null {
    const index = this.data.categories.findIndex(c => c.id === id);
    if (index === -1) return null;
    this.data.categories[index] = { ...this.data.categories[index], ...updates };
    this.save();
    return this.data.categories[index];
  }

  public deleteCategory(id: string): boolean {
    const initialLen = this.data.categories.length;
    this.data.categories = this.data.categories.filter(c => c.id !== id);
    if (this.data.categories.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Channels ---
  public getChannels(): Channel[] {
    return this.data.channels.sort((a, b) => a.order - b.order);
  }

  public getChannel(id: string): Channel | undefined {
    return this.data.channels.find(c => c.id === id);
  }

  public addChannel(ch: Omit<Channel, 'id' | 'created_at' | 'updated_at' | 'status' | 'failure_count' | 'success_count' | 'uptime_percentage'>): Channel {
    const newCh: Channel = {
      ...ch,
      id: 'ch_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      status: 'CHECKING',
      failure_count: 0,
      success_count: 0,
      uptime_percentage: 100,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.data.channels.push(newCh);
    this.save();
    return newCh;
  }

  public addChannelsBatch(channelsList: Array<Omit<Channel, 'id' | 'created_at' | 'updated_at' | 'status' | 'failure_count' | 'success_count' | 'uptime_percentage'>>): Channel[] {
    const added: Channel[] = [];
    const baseTime = Date.now();
    const nowIso = new Date().toISOString();

    for (let i = 0; i < channelsList.length; i++) {
      const ch = channelsList[i];
      const newCh: Channel = {
        ...ch,
        id: `ch_${baseTime}_${i}_${Math.random().toString(36).substr(2, 4)}`,
        status: 'CHECKING',
        failure_count: 0,
        success_count: 0,
        uptime_percentage: 100,
        created_at: nowIso,
        updated_at: nowIso
      };
      this.data.channels.push(newCh);
      added.push(newCh);
    }

    // Save only once for the entire batch!
    this.save();
    return added;
  }

  public updateChannel(id: string, updates: Partial<Channel>): Channel | null {
    const index = this.data.channels.findIndex(c => c.id === id);
    if (index === -1) return null;
    this.data.channels[index] = {
      ...this.data.channels[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.save();
    return this.data.channels[index];
  }

  public deleteChannel(id: string): boolean {
    const initialLen = this.data.channels.length;
    this.data.channels = this.data.channels.filter(c => c.id !== id);
    // Also remove from playlists
    this.data.playlists.forEach(pl => {
      pl.channel_ids = pl.channel_ids.filter(cid => cid !== id);
    });
    // Also remove from users allowed lists
    this.data.users.forEach(u => {
      u.allowed_channel_ids = u.allowed_channel_ids.filter(cid => cid !== id);
    });
    if (this.data.channels.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  public deleteChannelsBatch(ids: string[]): number {
    const idSet = new Set(ids);
    const initialLen = this.data.channels.length;
    this.data.channels = this.data.channels.filter(c => !idSet.has(c.id));
    
    this.data.playlists.forEach(pl => {
      pl.channel_ids = pl.channel_ids.filter(cid => !idSet.has(cid));
    });
    this.data.users.forEach(u => {
      u.allowed_channel_ids = u.allowed_channel_ids.filter(cid => !idSet.has(cid));
    });

    const deletedCount = initialLen - this.data.channels.length;
    if (deletedCount > 0) {
      this.save();
    }
    return deletedCount;
  }

  public clearAllChannels(): number {
    const count = this.data.channels.length;
    this.data.channels = [];
    this.data.playlists.forEach(pl => {
      pl.channel_ids = [];
    });
    this.data.users.forEach(u => {
      u.allowed_channel_ids = [];
    });
    this.save();
    return count;
  }

  // --- Playlists / Packages ---
  public getPlaylists(): PlaylistPackage[] {
    return this.data.playlists;
  }

  public getPlaylist(id: string): PlaylistPackage | undefined {
    return this.data.playlists.find(p => p.id === id);
  }

  public addPlaylist(pl: Omit<PlaylistPackage, 'id' | 'created_at' | 'updated_at'>): PlaylistPackage {
    const newPl: PlaylistPackage = {
      ...pl,
      id: 'pl_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.data.playlists.push(newPl);
    this.save();
    return newPl;
  }

  public updatePlaylist(id: string, updates: Partial<PlaylistPackage>): PlaylistPackage | null {
    const index = this.data.playlists.findIndex(p => p.id === id);
    if (index === -1) return null;
    this.data.playlists[index] = {
      ...this.data.playlists[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.save();
    return this.data.playlists[index];
  }

  public deletePlaylist(id: string): boolean {
    const initialLen = this.data.playlists.length;
    this.data.playlists = this.data.playlists.filter(p => p.id !== id);
    if (this.data.playlists.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  // --- Users / Subscribers ---
  public getUsers(): SubscriberUser[] {
    // Auto-update expired status
    const nowIso = new Date().toISOString();
    let changed = false;
    this.data.users.forEach(u => {
      if (u.status === 'active' && u.expire_date < nowIso) {
        u.status = 'expired';
        changed = true;
      }
    });
    if (changed) this.save();
    return this.data.users;
  }

  public getUser(id: string): SubscriberUser | undefined {
    return this.getUsers().find(u => u.id === id);
  }

  public getUserByUsername(username: string): SubscriberUser | undefined {
    return this.getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
  }

  public addUser(user: Omit<SubscriberUser, 'id' | 'created_at' | 'updated_at'>): SubscriberUser {
    const newUser: SubscriberUser = {
      ...user,
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  public updateUser(id: string, updates: Partial<SubscriberUser>): SubscriberUser | null {
    const index = this.data.users.findIndex(u => u.id === id);
    if (index === -1) return null;
    this.data.users[index] = {
      ...this.data.users[index],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.save();
    return this.data.users[index];
  }

  public deleteUser(id: string): boolean {
    const initialLen = this.data.users.length;
    this.data.users = this.data.users.filter(u => u.id !== id);
    // Remove active connections for this user
    this.data.connections = this.data.connections.filter(c => c.user_id !== id);
    if (this.data.users.length !== initialLen) {
      this.save();
      return true;
    }
    return false;
  }

  public renewUser(id: string, additionalDays: number): SubscriberUser | null {
    const user = this.getUser(id);
    if (!user) return null;
    
    let baseTime = new Date(user.expire_date).getTime();
    if (baseTime < Date.now()) {
      baseTime = Date.now();
    }
    const newExpire = new Date(baseTime + additionalDays * 24 * 60 * 60 * 1000).toISOString();
    return this.updateUser(id, {
      expire_date: newExpire,
      status: 'active'
    });
  }

  // --- Active Connections & Devices ---
  public getActiveConnections(): ActiveConnection[] {
    // Purge connections older than 2 minutes without ping
    const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const initialLen = this.data.connections.length;
    this.data.connections = this.data.connections.filter(c => c.is_active && c.last_ping >= cutoff);
    if (this.data.connections.length !== initialLen) {
      this.save();
    }
    return this.data.connections;
  }

  public getUserActiveConnectionCount(userId: string): number {
    return this.getActiveConnections().filter(c => c.user_id === userId).length;
  }

  public recordConnection(conn: Omit<ActiveConnection, 'id' | 'started_at' | 'last_ping' | 'is_active'>): ActiveConnection {
    const nowIso = new Date().toISOString();
    const newConn: ActiveConnection = {
      ...conn,
      id: 'conn_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      started_at: nowIso,
      last_ping: nowIso,
      is_active: true
    };
    this.data.connections.push(newConn);
    this.save();
    return newConn;
  }

  public pingConnection(connId: string): boolean {
    const conn = this.data.connections.find(c => c.id === connId);
    if (conn) {
      conn.last_ping = new Date().toISOString();
      this.save();
      return true;
    }
    return false;
  }

  public terminateConnection(connId: string): boolean {
    const index = this.data.connections.findIndex(c => c.id === connId);
    if (index !== -1) {
      this.data.connections[index].is_active = false;
      this.data.connections.splice(index, 1);
      this.save();
      return true;
    }
    return false;
  }

  // --- Monitoring Logs ---
  public getMonitoringLogs(limit = 100): MonitoringLog[] {
    return this.data.monitoring_logs.slice(-limit).reverse();
  }

  public addMonitoringLog(log: Omit<MonitoringLog, 'id' | 'checked_at'>): MonitoringLog {
    const newLog: MonitoringLog = {
      ...log,
      id: 'mlog_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      checked_at: new Date().toISOString()
    };
    this.data.monitoring_logs.push(newLog);
    // Keep max 1000 logs
    if (this.data.monitoring_logs.length > 1000) {
      this.data.monitoring_logs = this.data.monitoring_logs.slice(-1000);
    }
    this.save();
    return newLog;
  }

  // --- Notifications ---
  public getNotifications(unreadOnly = false): NotificationItem[] {
    if (unreadOnly) {
      return this.data.notifications.filter(n => !n.read).reverse();
    }
    return this.data.notifications.slice().reverse();
  }

  public addNotification(notif: Omit<NotificationItem, 'id' | 'created_at' | 'read'>): NotificationItem {
    const newNotif: NotificationItem = {
      ...notif,
      id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      read: false,
      created_at: new Date().toISOString()
    };
    this.data.notifications.push(newNotif);
    if (this.data.notifications.length > 200) {
      this.data.notifications = this.data.notifications.slice(-200);
    }
    this.save();
    return newNotif;
  }

  public markNotificationAsRead(id: string): boolean {
    const notif = this.data.notifications.find(n => n.id === id);
    if (notif) {
      notif.read = true;
      this.save();
      return true;
    }
    return false;
  }

  public markAllNotificationsAsRead() {
    this.data.notifications.forEach(n => n.read = true);
    this.save();
  }

  public clearAllNotifications() {
    this.data.notifications = [];
    this.save();
  }

  // --- Admin Logs ---
  public getAdminLogs(limit = 100): AdminLog[] {
    return this.data.admin_logs.slice(-limit).reverse();
  }

  public logAdminAction(adminUser: string, action: string, targetType: string, targetId: string, details: string, ip?: string) {
    const log: AdminLog = {
      id: 'alog_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      admin_user: adminUser,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
      ip,
      timestamp: new Date().toISOString()
    };
    this.data.admin_logs.push(log);
    if (this.data.admin_logs.length > 500) {
      this.data.admin_logs = this.data.admin_logs.slice(-500);
    }
    this.save();
  }

  // --- Server Config ---
  public getServerConfig(): ServerConfig {
    return this.data.server_config;
  }

  public updateServerConfig(updates: Partial<ServerConfig>): ServerConfig {
    this.data.server_config = { ...this.data.server_config, ...updates };
    this.save();
    return this.data.server_config;
  }
}

export const db = new Database();
