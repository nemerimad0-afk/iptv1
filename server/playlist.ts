import { db } from './db.js';
import { Channel, SubscriberUser } from './types.js';

export class PlaylistService {
  /**
   * Filter channels that the user is authorized to access
   */
  public getUserAllowedChannels(user: SubscriberUser): Channel[] {
    const allChannels = db.getChannels().filter(c => c.is_active);

    // If user is disabled or expired, return empty list
    if (user.status !== 'active' || new Date(user.expire_date).getTime() < Date.now()) {
      return [];
    }

    // 1. Explicit channel IDs
    const allowedChannelSet = new Set<string>(user.allowed_channel_ids || []);

    // 2. Allowed Playlists
    if (user.allowed_playlist_ids && user.allowed_playlist_ids.length > 0) {
      const allPlaylists = db.getPlaylists();
      user.allowed_playlist_ids.forEach(plId => {
        const pl = allPlaylists.find(p => p.id === plId && p.is_active);
        if (pl) {
          pl.channel_ids.forEach(cid => allowedChannelSet.add(cid));
        }
      });
    }

    // 3. Allowed Categories
    const allowedCategorySet = new Set<string>(user.allowed_category_ids || []);

    // If no specific channels, categories, or playlists were set, default to all active channels
    const hasRestrictions = 
      (user.allowed_channel_ids && user.allowed_channel_ids.length > 0) ||
      (user.allowed_playlist_ids && user.allowed_playlist_ids.length > 0) ||
      (user.allowed_category_ids && user.allowed_category_ids.length > 0);

    if (!hasRestrictions) {
      return allChannels;
    }

    return allChannels.filter(channel => {
      if (allowedChannelSet.has(channel.id)) return true;
      if (allowedCategorySet.has(channel.category_id)) return true;
      return false;
    });
  }

  /**
   * Generate standard M3U / M3U8 Playlist
   */
  public generateM3U(user: SubscriberUser, baseUrl: string, useProxy = true, outputFormat = 'm3u8'): string {
    const channels = this.getUserAllowedChannels(user);
    const categories = db.getCategories();
    const catMap = new Map<string, string>();
    categories.forEach(c => {
      catMap.set(c.id, `${c.name_ar} | ${c.name_en}`);
    });

    const ext = outputFormat === 'ts' ? '.ts' : '.m3u8';
    const epgUrl = `${baseUrl}/xmltv.php?username=${encodeURIComponent(user.username)}&password=${encodeURIComponent(user.password)}`;

    let m3u = `#EXTM3U x-tvg-url="${epgUrl}" url-tvg="${epgUrl}"\n`;

    channels.forEach(ch => {
      const groupTitle = catMap.get(ch.category_id) || 'General';
      const logo = ch.logo_url || '';
      const streamUrl = useProxy
        ? `${baseUrl}/live/${encodeURIComponent(user.username)}/${encodeURIComponent(user.password)}/${ch.id}${ext}`
        : ch.stream_url;

      m3u += `#EXTINF:-1 tvg-id="${ch.id}" tvg-name="${ch.name}" tvg-logo="${logo}" group-title="${groupTitle}",${ch.name}\n`;
      m3u += `${streamUrl}\n`;
    });

    return m3u;
  }

  /**
   * Generate XMLTV EPG Document for IPTV Players
   */
  public generateXMLTV(user: SubscriberUser): string {
    const channels = this.getUserAllowedChannels(user);
    const now = new Date();
    const nowStr = now.toISOString().replace(/[-:T]/g, '').slice(0, 14) + ' +0000';
    const endStr = new Date(now.getTime() + 6 * 3600000).toISOString().replace(/[-:T]/g, '').slice(0, 14) + ' +0000';

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<!DOCTYPE tv SYSTEM "xmltv.dtd">\n';
    xml += '<tv generator-info-name="IPTV-Core-Engine" generator-info-url="https://github.com">\n';

    channels.forEach(ch => {
      xml += `  <channel id="${ch.id}">\n`;
      xml += `    <display-name lang="ar">${ch.name}</display-name>\n`;
      if (ch.logo_url) {
        xml += `    <icon src="${ch.logo_url}" />\n`;
      }
      xml += `  </channel>\n`;
    });

    channels.forEach(ch => {
      xml += `  <programme start="${nowStr}" stop="${endStr}" channel="${ch.id}">\n`;
      xml += `    <title lang="ar">بث مباشر - ${ch.name}</title>\n`;
      xml += `    <desc lang="ar">البث المباشر المستمر لقناة ${ch.name} بجودة ${ch.resolution || 'HD'}</desc>\n`;
      xml += `  </programme>\n`;
    });

    xml += '</tv>\n';
    return xml;
  }

  /**
   * Xtream Codes API Response for User Auth & Server Info
   */
  public getXtreamAuthResponse(user: SubscriberUser, baseUrl: string) {
    const config = db.getServerConfig();
    let hostname = 'localhost';
    let port = '3000';
    let protocol = 'http';

    try {
      const urlObj = new URL(baseUrl);
      hostname = urlObj.hostname;
      port = urlObj.port || (urlObj.protocol === 'https:' ? '443' : '80');
      protocol = urlObj.protocol.replace(':', '');
    } catch (e) {
      // fallback
    }

    const expireTimestamp = Math.floor(new Date(user.expire_date).getTime() / 1000);
    const createdTimestamp = Math.floor(new Date(user.created_at).getTime() / 1000);
    const isAuth = user.status === 'active' && new Date(user.expire_date).getTime() > Date.now();
    const currentActiveConns = db.getUserActiveConnectionCount(user.id);

    return {
      user_info: {
        username: user.username,
        password: user.password,
        message: isAuth ? 'Active Subscriber' : 'Account Disabled or Expired',
        auth: isAuth ? 1 : 0,
        status: isAuth ? 'Active' : 'Expired',
        exp_date: expireTimestamp.toString(),
        is_trial: '0',
        active_cons: currentActiveConns.toString(),
        created_at: createdTimestamp.toString(),
        max_connections: (user.allowed_devices || 1).toString(),
        allowed_output_formats: ['m3u8', 'ts', 'rtmp']
      },
      server_info: {
        url: hostname,
        port: port,
        https_port: protocol === 'https' ? port : '443',
        server_protocol: protocol,
        rtmp_server: '',
        timezone: config.timezone || 'UTC+3 (Riyadh/Cairo)',
        timestamp_now: Math.floor(Date.now() / 1000),
        time_now: new Date().toISOString().replace('T', ' ').substring(0, 19),
        version: '2.9.3-iptv-core'
      }
    };
  }

  /**
   * Xtream Codes Live Categories list
   */
  public getXtreamCategories() {
    const categories = db.getCategories().filter(c => c.is_active);
    return categories.map((cat, idx) => ({
      category_id: cat.id,
      category_name: `${cat.name_ar} - ${cat.name_en}`,
      parent_id: 0
    }));
  }

  /**
   * Xtream Codes Live Streams list
   */
  public getXtreamLiveStreams(user: SubscriberUser, baseUrl: string, categoryId?: string) {
    let channels = this.getUserAllowedChannels(user);
    if (categoryId) {
      channels = channels.filter(c => c.category_id === categoryId);
    }

    return channels.map((ch, idx) => {
      const cat = db.getCategory(ch.category_id);
      return {
        num: idx + 1,
        name: ch.name,
        stream_type: 'live',
        stream_id: ch.id,
        stream_icon: ch.logo_url || '',
        epg_channel_id: ch.id,
        added: Math.floor(new Date(ch.created_at).getTime() / 1000).toString(),
        category_id: ch.category_id,
        category_name: cat ? cat.name_en : 'General',
        custom_sid: '',
        tv_archive: 0,
        direct_source: '',
        tv_archive_duration: 0
      };
    });
  }
}

export const playlistService = new PlaylistService();
