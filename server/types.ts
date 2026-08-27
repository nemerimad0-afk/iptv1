export interface AdminUser {
  id: string;
  username: string;
  password_hash: string;
  role: 'super_admin' | 'admin';
  api_key: string;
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
  resolution: string; // e.g. "1080p", "720p", "4K"
  order: number;
  is_active: boolean;
  notes?: string;
  
  // Monitoring info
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
  password: string; // For IPTV client authentication (Xtream Codes / M3U)
  status: UserStatus;
  start_date: string;
  expire_date: string;
  allowed_devices: number; // Max concurrent connections (e.g. 1, 2, 5)
  allowed_category_ids: string[]; // empty means all allowed
  allowed_channel_ids: string[]; // empty means all allowed in category or playlist
  allowed_playlist_ids: string[];
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  last_activity?: string;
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
  error_message?: string;
  checked_at: string;
}

export type NotificationType = 
  | 'stream_down'
  | 'stream_up'
  | 'user_expired'
  | 'user_expiring_soon'
  | 'max_connections_exceeded'
  | 'system';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  channel_id?: string;
  user_id?: string;
  read: boolean;
  created_at: string;
}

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

export interface ServerConfig {
  server_name: string;
  host_url: string;
  port: number;
  admin_path?: string; // Secret custom path for admin panel (e.g. '/admin_secret' or '/manager_7319')
  hide_admin_on_root?: boolean; // When true, the root URL '/' opens the Subscriber Web Player
  auto_monitor_enabled: boolean;
  auto_monitor_interval_sec: number;
  xtream_api_enabled: boolean;
  max_connections_default: number;
  admin_contact: string;
  timezone: string;
}

export interface DatabaseSchema {
  admin: AdminUser;
  categories: Category[];
  channels: Channel[];
  playlists: PlaylistPackage[];
  users: SubscriberUser[];
  connections: ActiveConnection[];
  monitoring_logs: MonitoringLog[];
  notifications: NotificationItem[];
  admin_logs: AdminLog[];
  server_config: ServerConfig;
}
