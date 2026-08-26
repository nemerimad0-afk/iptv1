import { StreamType } from '../src/types.js';

export interface ParsedChannelCandidate {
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

export interface XtreamServerInfo {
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

export interface ImportPreviewResult {
  source_type: 'm3u' | 'xtream';
  server_info?: XtreamServerInfo;
  total_found: number;
  categories_found: string[];
  channels: ParsedChannelCandidate[];
}

const DEFAULT_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

function detectResolution(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('4k') || lower.includes('uhd') || lower.includes('2160p')) return '4K UltraHD';
  if (lower.includes('1080p') || lower.includes('fhd') || lower.includes('1080')) return '1080p FHD';
  if (lower.includes('720p') || lower.includes('hd') || lower.includes('720')) return '720p HD';
  if (lower.includes('hevc') || lower.includes('h.265') || lower.includes('h265')) return '1080p HEVC';
  if (lower.includes('sd') || lower.includes('576p') || lower.includes('480p')) return 'SD 576p';
  return '1080p FHD';
}

function detectStreamType(url: string): StreamType {
  const lower = url.toLowerCase();
  if (lower.includes('.m3u8') || lower.includes('hls') || lower.includes('/hls/')) return 'HLS';
  if (lower.includes('.ts') || lower.includes('mpegts')) return 'HTTP';
  if (lower.startsWith('rtmp://')) return 'RTMP';
  if (lower.startsWith('https://')) return 'HTTPS';
  return 'HTTP';
}

function detectCountry(title: string, group: string): string {
  const text = `${title} ${group}`.toUpperCase();
  if (text.includes('ARAB') || text.includes('EGY') || text.includes('KSA') || text.includes('BEIN') || text.includes('OSN') || text.includes('MBC') || text.includes('عرب') || text.includes('مصر') || text.includes('سعودي')) return 'Arabic / MENA';
  if (text.includes('UK') || text.includes('GB') || text.includes('BRITISH') || text.includes('SKY UK')) return 'United Kingdom';
  if (text.includes('USA') || text.includes('US') || text.includes('AMERICA')) return 'USA';
  if (text.includes('FR') || text.includes('FRANCE')) return 'France';
  if (text.includes('ES') || text.includes('SPAIN')) return 'Spain';
  if (text.includes('DE') || text.includes('GERMANY')) return 'Germany';
  if (text.includes('IT') || text.includes('ITALY')) return 'Italy';
  if (text.includes('TR') || text.includes('TURKEY') || text.includes('TURK')) return 'Turkey';
  return 'International';
}

function detectLanguage(title: string, group: string): string {
  const text = `${title} ${group}`.toLowerCase();
  if (/[\u0600-\u06FF]/.test(text) || text.includes('ar:') || text.includes('arabic') || text.includes('bein') || text.includes('osn') || text.includes('mbc')) return 'Arabic';
  if (text.includes('french') || text.includes('fr:')) return 'French';
  if (text.includes('spanish') || text.includes('es:')) return 'Spanish';
  if (text.includes('german') || text.includes('de:')) return 'German';
  if (text.includes('turkish') || text.includes('tr:')) return 'Turkish';
  return 'Arabic / English';
}

/**
 * Parse raw M3U / M3U Plus playlist text into candidate channels
 */
export function parseM3UPlaylist(content: string, baseSourceUrl?: string): ImportPreviewResult {
  const lines = content.split(/\r?\n/);
  const channels: ParsedChannelCandidate[] = [];
  const categoriesSet = new Set<string>();

  let currentExtInf: {
    tvgId?: string;
    tvgName?: string;
    tvgLogo?: string;
    groupTitle?: string;
    title: string;
  } | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      // Parse EXTINF metadata
      const tvgIdMatch = line.match(/tvg-id="([^"]*)"/i);
      const tvgNameMatch = line.match(/tvg-name="([^"]*)"/i);
      const tvgLogoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const groupTitleMatch = line.match(/group-title="([^"]*)"/i);

      // Title is after the last comma
      const commaIndex = line.lastIndexOf(',');
      let rawTitle = commaIndex !== -1 ? line.substring(commaIndex + 1).trim() : 'قناة غير معنونة';

      if (!rawTitle && tvgNameMatch && tvgNameMatch[1]) {
        rawTitle = tvgNameMatch[1];
      }

      currentExtInf = {
        tvgId: tvgIdMatch ? tvgIdMatch[1] : undefined,
        tvgName: tvgNameMatch ? tvgNameMatch[1] : undefined,
        tvgLogo: tvgLogoMatch ? tvgLogoMatch[1] : undefined,
        groupTitle: groupTitleMatch ? groupTitleMatch[1] : undefined,
        title: rawTitle || 'قناة غير معنونة'
      };
    } else if (line.startsWith('#EXTGRP:')) {
      if (currentExtInf && !currentExtInf.groupTitle) {
        currentExtInf.groupTitle = line.replace('#EXTGRP:', '').trim();
      }
    } else if (!line.startsWith('#')) {
      // This is the stream URL
      if (currentExtInf) {
        let streamUrl = line;

        // Resolve relative URL if baseSourceUrl is provided
        if (baseSourceUrl && !streamUrl.startsWith('http://') && !streamUrl.startsWith('https://') && !streamUrl.startsWith('rtmp://')) {
          try {
            streamUrl = new URL(streamUrl, baseSourceUrl).toString();
          } catch (e) {
            // Keep original
          }
        }

        const categoryName = (currentExtInf.groupTitle || 'قنوات عامة').trim();
        categoriesSet.add(categoryName);

        const channelTitle = currentExtInf.title || currentExtInf.tvgName || 'قناة بدون اسم';
        const logoUrl = currentExtInf.tvgLogo || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=120&auto=format&fit=crop&q=80';

        channels.push({
          id: `imp_${channels.length + 1}_${Math.random().toString(36).substring(2, 6)}`,
          name: channelTitle,
          category_name: categoryName,
          logo_url: logoUrl,
          stream_url: streamUrl,
          stream_type: detectStreamType(streamUrl),
          resolution: detectResolution(channelTitle),
          country: detectCountry(channelTitle, categoryName),
          language: detectLanguage(channelTitle, categoryName),
          tvg_id: currentExtInf.tvgId,
          num: channels.length + 1
        });

        currentExtInf = null;
      }
    }
  }

  return {
    source_type: 'm3u',
    total_found: channels.length,
    categories_found: Array.from(categoriesSet),
    channels
  };
}

/**
 * Fetch and parse M3U from remote URL
 */
export async function fetchAndParseM3U(url: string): Promise<ImportPreviewResult> {
  if (!url || !url.startsWith('http')) {
    throw new Error('رابط M3U غير صالح، يجب أن يبدأ بـ http:// أو https://');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 35000); // 35 seconds max for large playlists

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': DEFAULT_USER_AGENT,
        'Accept': '*/*'
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`فشل تحميل ملف M3U من السيرفر (HTTP ${response.status}: ${response.statusText})`);
    }

    const text = await response.text();
    if (!text || text.length < 10) {
      throw new Error('محتوى ملف M3U فارغ أو غير صالح');
    }

    return parseM3UPlaylist(text, url);
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('استغرقت عملية تحميل قائمة M3U وقتاً طويلاً وتجاوزت المهلة المحددة.');
    }
    throw new Error(error.message || 'تعذر الاتصال برابط M3U المحدد');
  }
}

/**
 * Connect to Xtream Codes API and fetch categories & live streams
 */
export async function fetchXtreamChannels(rawHost: string, rawUsername: string, rawPassword: string): Promise<ImportPreviewResult> {
  let host = (rawHost || '').trim();
  const username = (rawUsername || '').trim();
  const password = (rawPassword || '').trim();

  if (!host || !username || !password) {
    throw new Error('يرجى إدخال رابط السيرفر واسم المستخدم وكلمة المرور');
  }

  // Normalize host
  if (!host.startsWith('http://') && !host.startsWith('https://')) {
    host = 'http://' + host;
  }
  host = host.replace(/\/$/, '');

  const authUrl = `${host}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    // 1. Authenticate with Xtream Server
    const authRes = await fetch(authUrl, {
      headers: {
        'User-Agent': DEFAULT_USER_AGENT,
        'Accept': 'application/json'
      },
      signal: controller.signal
    });

    if (!authRes.ok) {
      throw new Error(`فشل الاتصال بسيرفر إكستريم (HTTP ${authRes.status}: ${authRes.statusText})`);
    }

    const authData: any = await authRes.json().catch(() => null);
    if (!authData || !authData.user_info) {
      throw new Error('استجابة السيرفر غير صالحة كـ Xtream Codes API');
    }

    const userInfo = authData.user_info;
    if (userInfo.auth === 0 || userInfo.status === 'Disabled' || userInfo.status === 'Expired') {
      throw new Error(`فشل المصادقة مع السيرفر: ${userInfo.status || 'بيانات الدخول غير صحيحة أو الحساب منتهي'}`);
    }

    const serverInfo: XtreamServerInfo = {
      auth: userInfo.auth || 1,
      status: userInfo.status || 'Active',
      exp_date: userInfo.exp_date ? new Date(Number(userInfo.exp_date) * 1000).toISOString() : undefined,
      is_trial: userInfo.is_trial,
      active_cons: userInfo.active_cons,
      max_connections: userInfo.max_connections || '1',
      server_name: authData.server_info?.server_name || 'Xtream Server',
      url: host,
      port: authData.server_info?.port,
      https_port: authData.server_info?.https_port,
      server_protocol: authData.server_info?.server_protocol || 'http',
      timezone: authData.server_info?.timezone
    };

    // 2. Fetch Live Categories & Streams in parallel
    const [categoriesRes, streamsRes] = await Promise.all([
      fetch(`${host}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&action=get_live_categories`, {
        headers: { 'User-Agent': DEFAULT_USER_AGENT, 'Accept': 'application/json' },
        signal: controller.signal
      }).then(r => r.json()).catch(() => []),
      fetch(`${host}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&action=get_live_streams`, {
        headers: { 'User-Agent': DEFAULT_USER_AGENT, 'Accept': 'application/json' },
        signal: controller.signal
      }).then(r => r.json()).catch(() => [])
    ]);

    clearTimeout(timeoutId);

    // Build category map: category_id -> category_name
    const categoryMap = new Map<string, string>();
    const categoriesFound: string[] = [];

    if (Array.isArray(categoriesRes)) {
      categoriesRes.forEach((cat: any) => {
        if (cat && cat.category_id) {
          const catName = (cat.category_name || 'عام').trim();
          categoryMap.set(String(cat.category_id), catName);
          if (!categoriesFound.includes(catName)) {
            categoriesFound.push(catName);
          }
        }
      });
    }

    const channels: ParsedChannelCandidate[] = [];

    if (Array.isArray(streamsRes)) {
      streamsRes.forEach((stream: any, index: number) => {
        if (!stream || !stream.stream_id) return;

        const streamId = stream.stream_id;
        const ext = stream.container_extension || 'ts';
        const streamUrl = `${host}/live/${username}/${password}/${streamId}.${ext}`;
        const catId = String(stream.category_id || '');
        const catName = categoryMap.get(catId) || (catId ? `قسم ${catId}` : 'قنوات عامة');

        const title = (stream.name || `قناة ${streamId}`).trim();
        const logo = stream.stream_icon || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=120&auto=format&fit=crop&q=80';

        channels.push({
          id: `xt_${streamId}_${index}`,
          name: title,
          category_name: catName,
          logo_url: logo,
          stream_url: streamUrl,
          stream_type: ext === 'm3u8' ? 'HLS' : 'HTTP',
          resolution: detectResolution(title),
          country: detectCountry(title, catName),
          language: detectLanguage(title, catName),
          tvg_id: stream.epg_channel_id || String(streamId),
          num: stream.num || index + 1
        });
      });
    }

    return {
      source_type: 'xtream',
      server_info: serverInfo,
      total_found: channels.length,
      categories_found: categoriesFound.length > 0 ? categoriesFound : Array.from(new Set(channels.map(c => c.category_name))),
      channels
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('استغرقت عملية الاتصال بسيرفر إكستريم وقتاً طويلاً وتجاوزت المهلة.');
    }
    throw new Error(error.message || 'تعذر الاتصال بسيرفر إكستريم');
  }
}
