export interface AdminAuth {
  id: string;
  username: string;
  role: string;
  created_at: string;
  last_login?: string;
}

export interface Category {
  id: string;
  name_ar: string;
  name_en: string;
  icon: string;
  color: string;
  order: number;
  is_active: boolean;
  created_at: string;
}

export type StreamType = 'HLS' | 'M3U8' | 'HTTP' | 'HTTPS' | 'RTMP';
export type StreamStatus = 'ONLINE' | 'OFFLINE' | 'CHECKING' | 'ERROR';

export interface Channel {
  id: string;
  name: string;
  category_id: string;
  country: string;
  language: string;
  logo_url: string;
  stream_url: string;
  stream_type: StreamType;
  resolution: string;
  order: number;
  is_active: boolean;
  notes?: string;
  status: StreamStatus;
  last_check?: string;
  response_time_ms?: number;
  failure_count: number;
  success_count: number;
  uptime_percentage: number;
  last_error?: string;
  created_at: string;
  updated_at: string;
}

export interface PlaylistPackage {
  id: string;
  name: string;
  description: string;
  channel_ids: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type UserStatus = 'active' | 'disabled' | 'expired';

export interface SubscriberUser {
  id: string;
  username: string;
  password: string;
  status: UserStatus;
  start_date: string;
  expire_date: string;
  allowed_devices: number;
  allowed_category_ids: string[];
  allowed_channel_ids: string[];
  allowed_playlist_ids: string[];
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  last_activity?: string;
  active_connections_count?: number;
  playlist_m3u_url?: string;
  direct_m3u_url?: string;
  server_host?: string;
}

export interface ActiveConnection {
  id: string;
  user_id: string;
  username: string;
  channel_id: string;
  channel_name: string;
  ip: string;
  user_agent: string;
  started_at: string;
  last_ping: string;
  is_active: boolean;
}

export interface MonitoringLog {
  id: string;
  channel_id: string;
  channel_name: string;
  stream_url: string;
  status: StreamStatus;
  response_time_ms: number;
  http_status?: number;
  http_status_code?: number;
  error_message?: string;
  checked_at: string;
}

export type StreamCheckLog = MonitoringLog;

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  channel_id?: string;
  user_id?: string;
  read: boolean;
  is_read?: boolean;
  created_at: string;
}

export type Notification = NotificationItem;

export interface AdminLog {
  id: string;
  admin_user: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  ip?: string;
  timestamp: string;
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  expiredUsers: number;
  disabledUsers: number;
  totalChannels: number;
  onlineChannels: number;
  offlineChannels: number;
  errorChannels: number;
  activePlaylists: number;
  activeConnections: number;
  avgResponseTime: number;
  unreadNotifications: number;
  categoryStats: {
    id: string;
    name_ar: string;
    name_en: string;
    color: string;
    channelCount: number;
    onlineCount: number;
  }[];
}

export interface ServerSettings {
  server_name: string;
  host_url: string;
  current_base_url?: string;
  port: number;
  admin_path?: string;
  hide_admin_on_root?: boolean;
  auto_monitor_enabled: boolean;
  auto_monitor_interval_sec: number;
  xtream_api_enabled: boolean;
  max_connections_default: number;
  admin_contact: string;
  timezone: string;
}

export interface SubscriberSession {
  user: {
    id: string;
    username: string;
    password: string;
    status: UserStatus;
    start_date: string;
    expire_date: string;
    allowed_devices: number;
    active_connections_count: number;
    notes?: string;
  };
  server: {
    host: string;
    port: string;
    protocol: string;
  };
  playlist: {
    m3u_url: string;
    direct_m3u_url: string;
    xtream_host: string;
    xtream_user: string;
    xtream_pass: string;
  };
  channels: {
    id: string;
    name: string;
    category_id: string;
    country: string;
    language: string;
    logo_url: string;
    resolution: string;
    status: StreamStatus;
    stream_url: string;
  }[];
}

export type ViewMode = 
  | 'dashboard'
  | 'channels'
  | 'categories'
  | 'playlists'
  | 'users'
  | 'connections'
  | 'monitoring'
  | 'notifications'
  | 'reports'
  | 'settings'
  | 'subscriber_portal';

export interface ImportedChannelCandidate {
  id: string;
  name: string;
  category_name: string;
  logo_url: string;
  stream_url: string;
  stream_type: StreamType;
  resolution: string;
  country: string;
  language: string;
  tvg_id?: string;
  num?: number;
}

export interface XtreamServerAuthInfo {
  auth: number;
  status: string;
  exp_date?: string;
  is_trial?: string | number;
  active_cons?: string | number;
  max_connections?: string | number;
  server_name?: string;
  url?: string;
  port?: string;
  https_port?: string;
  server_protocol?: string;
  timezone?: string;
}

export interface ImportPreviewResponse {
  source_type: 'm3u' | 'xtream';
  server_info?: XtreamServerAuthInfo;
  total_found: number;
  categories_found: string[];
  channels: ImportedChannelCandidate[];
}

export interface BatchImportChannelItem {
  name: string;
  category_name: string;
  target_category_id?: string;
  logo_url?: string;
  stream_url: string;
  stream_type?: StreamType;
  resolution?: string;
  country?: string;
  language?: string;
  is_active?: boolean;
}

export interface BatchImportRequest {
  channels: BatchImportChannelItem[];
  auto_create_categories?: boolean;
  default_category_id?: string;
  default_resolution?: string;
  default_country?: string;
  default_language?: string;
}

export interface BatchImportResult {
  success: boolean;
  imported_count: number;
  categories_created: number;
  errors_count: number;
  message: string;
}

