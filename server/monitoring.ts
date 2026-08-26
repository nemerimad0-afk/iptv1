import { db } from './db.js';
import { Channel, StreamStatus } from './types.js';

export class StreamMonitorService {
  private isCheckingAll = false;
  private intervalId: NodeJS.Timeout | null = null;

  constructor() {
    this.startAutoMonitoring();
  }

  public startAutoMonitoring() {
    const config = db.getServerConfig();
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (config.auto_monitor_enabled) {
      const intervalMs = Math.max(30, config.auto_monitor_interval_sec || 180) * 1000;
      this.intervalId = setInterval(() => {
        this.runMonitoringCycle();
      }, intervalMs);
      console.log(`[StreamMonitor] Background monitoring active (every ${config.auto_monitor_interval_sec}s)`);
    }
  }

  public stopAutoMonitoring() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public async runMonitoringCycle() {
    if (this.isCheckingAll) return;
    this.isCheckingAll = true;
    try {
      await this.checkAllStreams();
      this.checkSubscriberExpirations();
    } catch (err) {
      console.error('[StreamMonitor] Cycle error:', err);
    } finally {
      this.isCheckingAll = false;
    }
  }

  public async checkSingleStream(channel: Channel): Promise<{
    status: StreamStatus;
    responseTime: number;
    httpStatus?: number;
    error?: string;
  }> {
    const startTime = Date.now();
    let status: StreamStatus = 'ONLINE';
    let httpStatus: number | undefined;
    let errorMsg: string | undefined;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      // Perform a HEAD or Range GET request to verify stream availability without downloading entire file
      const response = await fetch(channel.stream_url, {
        method: 'GET',
        headers: {
          'User-Agent': 'IPTV-Stream-Core/2.0 (VLC/3.0.18)',
          'Range': 'bytes=0-1024',
          'Accept': '*/*'
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      httpStatus = response.status;

      if (response.ok || response.status === 206 || response.status === 302 || response.status === 301 || response.status === 307) {
        status = 'ONLINE';
      } else if (response.status === 404 || response.status === 410 || response.status >= 500) {
        status = 'OFFLINE';
        errorMsg = `HTTP Error ${response.status}: ${response.statusText}`;
      } else if (response.status === 401 || response.status === 403) {
        status = 'ERROR';
        errorMsg = `Access Denied / Forbidden (${response.status})`;
      } else {
        status = 'ONLINE';
      }
    } catch (e: any) {
      if (e.name === 'AbortError') {
        status = 'OFFLINE';
        errorMsg = 'Connection Timeout (No response in 6000ms)';
      } else {
        status = 'ERROR';
        errorMsg = e.message || 'Stream socket connection failed';
      }
    }

    const responseTime = Date.now() - startTime;
    const previousStatus = channel.status;

    // Update Channel stats
    const totalPreviousChecks = (channel.success_count || 0) + (channel.failure_count || 0);
    const newSuccess = status === 'ONLINE' ? (channel.success_count || 0) + 1 : (channel.success_count || 0);
    const newFailure = status !== 'ONLINE' ? (channel.failure_count || 0) + 1 : (channel.failure_count || 0);
    const totalChecks = newSuccess + newFailure;
    const uptimePercentage = totalChecks > 0 ? Math.round((newSuccess / totalChecks) * 100) : 100;

    db.updateChannel(channel.id, {
      status,
      last_check: new Date().toISOString(),
      response_time_ms: responseTime,
      success_count: newSuccess,
      failure_count: newFailure,
      uptime_percentage: uptimePercentage,
      last_error: errorMsg || (status === 'ONLINE' ? undefined : channel.last_error)
    });

    // Record Log
    db.addMonitoringLog({
      channel_id: channel.id,
      channel_name: channel.name,
      stream_url: channel.stream_url,
      status,
      response_time_ms: responseTime,
      http_status: httpStatus,
      error_message: errorMsg
    });

    // Check for status change alerts
    if (previousStatus === 'ONLINE' && (status === 'OFFLINE' || status === 'ERROR')) {
      db.addNotification({
        type: 'stream_down',
        title: `توقف بث قناة: ${channel.name}`,
        message: `توقف مصدر البث عن الاستجابة. الحالة: ${status} (${errorMsg || 'لا يوجد استجابة'})`,
        channel_id: channel.id
      });
    } else if ((previousStatus === 'OFFLINE' || previousStatus === 'ERROR') && status === 'ONLINE') {
      db.addNotification({
        type: 'stream_up',
        title: `استعادة بث قناة: ${channel.name}`,
        message: `عاد مصدر البث للعمل بنجاح وبزمن استجابة ${responseTime}ms.`,
        channel_id: channel.id
      });
    }

    return { status, responseTime, httpStatus, error: errorMsg };
  }

  public async checkAllStreams() {
    const channels = db.getChannels().filter(c => c.is_active);
    console.log(`[StreamMonitor] Checking ${channels.length} active channels...`);
    
    let onlineCount = 0;
    let offlineCount = 0;
    let errorCount = 0;

    // Check in small batches of 3 to avoid overwhelming connections
    for (let i = 0; i < channels.length; i += 3) {
      const batch = channels.slice(i, i + 3);
      await Promise.all(
        batch.map(async (ch) => {
          const res = await this.checkSingleStream(ch);
          if (res.status === 'ONLINE') onlineCount++;
          else if (res.status === 'OFFLINE') offlineCount++;
          else errorCount++;
        })
      );
    }

    return { onlineCount, offlineCount, errorCount, total: channels.length };
  }

  public checkSubscriberExpirations() {
    const users = db.getUsers();
    const nowTime = Date.now();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

    users.forEach(u => {
      const expireTime = new Date(u.expire_date).getTime();
      const diff = expireTime - nowTime;

      if (diff <= 0 && u.status === 'active') {
        db.updateUser(u.id, { status: 'expired' });
        db.addNotification({
          type: 'user_expired',
          title: `انتهاء اشتراك المستخدم: ${u.username}`,
          message: `انتهت صلاحية اشتراك المستخدم ${u.username} في تاريخ ${new Date(u.expire_date).toLocaleDateString('ar')}.`,
          user_id: u.id
        });
      } else if (diff > 0 && diff <= threeDaysMs && u.status === 'active') {
        // Expiring in less than 3 days
        const hoursLeft = Math.ceil(diff / (1000 * 60 * 60));
        // Check if we already alerted recently
        const recentNotifs = db.getNotifications().filter(n => n.type === 'user_expiring_soon' && n.user_id === u.id);
        if (recentNotifs.length === 0) {
          db.addNotification({
            type: 'user_expiring_soon',
            title: `اقتراب انتهاء اشتراك: ${u.username}`,
            message: `متبقي على انتهاء اشتراك المستخدم ${u.username} حوالي ${hoursLeft} ساعة.`,
            user_id: u.id
          });
        }
      }
    });
  }
}

export const streamMonitor = new StreamMonitorService();
