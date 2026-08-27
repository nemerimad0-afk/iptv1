import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, generateToken } from './server/db.js';
import { streamMonitor } from './server/monitoring.js';
import { playlistService } from './server/playlist.js';
import { fetchAndParseM3U, parseM3UPlaylist, fetchXtreamChannels } from './server/iptv_import.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middlewares with high payload capacity for large M3U playlist imports
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // CORS for IPTV players & Web players
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Range');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Helper to determine base URL
  const getBaseUrl = (req: express.Request) => {
    // 1. Explicit query host parameter
    if (req.query.host && typeof req.query.host === 'string' && req.query.host.startsWith('http')) {
      return req.query.host.replace(/\/$/, '');
    }

    // 2. Custom host configured by admin in Settings (VPS, Domain, Ngrok, or Public URL)
    const config = db.getServerConfig();
    if (config.host_url && config.host_url.startsWith('http') && !config.host_url.includes('localhost') && !config.host_url.includes('0.0.0.0')) {
      return config.host_url.replace(/\/$/, '');
    }

    // 3. X-Forwarded-Host & X-Forwarded-Proto
    const xForwardedHost = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim();
    const xForwardedProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || 'https';
    if (xForwardedHost && !xForwardedHost.includes('localhost') && !xForwardedHost.includes('0.0.0.0')) {
      return `${xForwardedProto}://${xForwardedHost}`;
    }

    // 4. Origin header
    const origin = req.headers['origin'] as string;
    if (origin && origin.startsWith('http') && !origin.includes('localhost') && !origin.includes('0.0.0.0')) {
      return origin.replace(/\/$/, '');
    }

    // 5. Referer header
    const referer = req.headers['referer'] as string;
    if (referer && referer.startsWith('http') && !referer.includes('localhost') && !referer.includes('0.0.0.0')) {
      try {
        const u = new URL(referer);
        return `${u.protocol}//${u.host}`;
      } catch (e) {
        // ignore
      }
    }

    // 6. Host header
    const host = req.headers.host;
    if (host && !host.includes('localhost') && !host.includes('0.0.0.0')) {
      const proto = (req.headers['x-forwarded-proto'] as string) || (req.secure ? 'https' : 'http');
      return `${proto}://${host}`;
    }

    // 7. Local fallback
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    return `${proto}://${host || 'localhost:3000'}`;
  };

  // -------------------------------------------------------------
  // 1. PUBLIC IPTV PROTOCOL COMPATIBILITY (Xtream Codes, M3U & EPG)
  // -------------------------------------------------------------

  // /player_api.php - Standard Xtream Codes API
  app.get('/player_api.php', (req, res) => {
    let username = ((req.query.username || req.query.user || '') as string).trim();
    let password = ((req.query.password || req.query.pass || '') as string).trim();
    const action = req.query.action as string;
    const categoryId = req.query.category_id as string;

    try {
      username = decodeURIComponent(username);
      password = decodeURIComponent(password);
    } catch (e) {}

    if (!username || !password) {
      return res.status(401).json({ user_info: { auth: 0, status: 'Missing credentials' } });
    }

    const user = db.getUserByUsername(username);
    if (!user || (user.password !== password && decodeURIComponent(user.password) !== password)) {
      return res.status(401).json({ user_info: { auth: 0, status: 'Invalid username or password' } });
    }

    const baseUrl = getBaseUrl(req);

    if (!action) {
      // Return User & Server Info
      return res.json(playlistService.getXtreamAuthResponse(user, baseUrl));
    }

    if (action === 'get_live_categories') {
      return res.json(playlistService.getXtreamCategories());
    }

    if (action === 'get_live_streams') {
      return res.json(playlistService.getXtreamLiveStreams(user, baseUrl, categoryId));
    }

    if (action === 'get_vod_categories' || action === 'get_series_categories') {
      return res.json([]);
    }

    if (action === 'get_vod_streams' || action === 'get_series') {
      return res.json([]);
    }

    return res.json({ error: 'Unsupported action' });
  });

  // /get.php / /m3u.php - Standard M3U Playlist Download & Streaming Endpoint (Xtream Format)
  app.get(['/get.php', '/m3u.php', '/m3u'], (req, res) => {
    let username = ((req.query.username || req.query.user || '') as string).trim();
    let password = ((req.query.password || req.query.pass || '') as string).trim();
    const output = (req.query.output || req.query.format || 'm3u8') as string;

    try {
      username = decodeURIComponent(username);
      password = decodeURIComponent(password);
    } catch (e) {}

    if (!username || !password) {
      return res.status(401).send('#EXTM3U\n#ERROR: Missing credentials');
    }

    const user = db.getUserByUsername(username);
    if (!user || (user.password !== password && decodeURIComponent(user.password) !== password)) {
      return res.status(401).send('#EXTM3U\n#ERROR: Invalid username or password');
    }

    if (user.status !== 'active' || new Date(user.expire_date).getTime() < Date.now()) {
      return res.status(403).send('#EXTM3U\n#ERROR: Account Expired or Disabled');
    }

    const baseUrl = getBaseUrl(req);
    const m3uContent = playlistService.generateM3U(user, baseUrl, true, output === 'ts' ? 'ts' : 'm3u8');

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Disposition', `inline; filename="${username}_playlist.m3u"`);
    return res.send(m3uContent);
  });

  // XMLTV EPG endpoint for smart IPTV apps
  app.get(['/xmltv.php', '/epg.php', '/xmltv'], (req, res) => {
    let username = ((req.query.username || req.query.user || '') as string).trim();
    let password = ((req.query.password || req.query.pass || '') as string).trim();

    try {
      username = decodeURIComponent(username);
      password = decodeURIComponent(password);
    } catch (e) {}

    const user = username ? db.getUserByUsername(username) : db.getUsers()[0];
    if (user && (user.password === password || !password)) {
      const xml = playlistService.generateXMLTV(user);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.send(xml);
    }

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.send('<?xml version="1.0" encoding="UTF-8"?><tv></tv>');
  });

  // Direct Playlist endpoint: /playlist/:username/:password.m3u or .m3u8
  app.get(['/playlist/:username/:password.m3u', '/playlist/:username/:password.m3u8', '/playlist/:username/:password'], (req, res) => {
    let { username, password } = req.params;
    try {
      username = decodeURIComponent(username);
      password = decodeURIComponent(password);
    } catch (e) {}

    const user = db.getUserByUsername(username);
    if (!user || (user.password !== password && decodeURIComponent(user.password) !== password)) {
      return res.status(401).send('#EXTM3U\n#ERROR: Unauthorized');
    }

    if (user.status !== 'active' || new Date(user.expire_date).getTime() < Date.now()) {
      return res.status(403).send('#EXTM3U\n#ERROR: Subscription Expired');
    }

    const baseUrl = getBaseUrl(req);
    const m3uContent = playlistService.generateM3U(user, baseUrl, true, 'm3u8');

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(m3uContent);
  });

  // Universal Live Stream Handler function (Handles both /live/:user/:pass/:streamId and /:user/:pass/:streamId)
  const handleLiveStream = async (req: express.Request, res: express.Response) => {
    let { username, password, streamId } = req.params;
    if (!streamId) {
      return res.status(400).send('Stream ID is required');
    }

    try {
      username = decodeURIComponent(username || '');
      password = decodeURIComponent(password || '');
    } catch (e) {}

    // Strip file extension
    const cleanStreamId = streamId.replace(/\.(m3u8|ts|mp4|avi|mkv)$/i, '');

    const user = db.getUserByUsername(username);
    if (!user || (user.password !== password && decodeURIComponent(user.password) !== password)) {
      return res.status(401).send('401 Unauthorized: Invalid IPTV credentials');
    }

    if (user.status !== 'active') {
      return res.status(403).send('403 Forbidden: Account is disabled');
    }

    if (new Date(user.expire_date).getTime() < Date.now()) {
      return res.status(403).send('403 Forbidden: Subscription has expired');
    }

    const allowedChannels = playlistService.getUserAllowedChannels(user);
    const channel = allowedChannels.find(c => 
      c.id === cleanStreamId || 
      c.id === `ch_${cleanStreamId}` ||
      c.id.replace(/^ch_/, '') === cleanStreamId ||
      String(c.order) === cleanStreamId
    );

    if (!channel) {
      return res.status(404).send('404 Channel Not Found or Access Not Permitted');
    }

    if (!channel.is_active) {
      return res.status(503).send('503 Service Unavailable: Channel is currently disabled by administrator');
    }

    // Check Max Concurrent Connections
    const activeConns = db.getActiveConnections().filter(c => c.user_id === user.id);
    const maxAllowed = user.allowed_devices || 1;
    
    // Extract true client IP (handle proxies)
    const rawIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const clientIp = rawIp.split(',')[0].trim();
    const userAgent = (req.headers['user-agent'] as string) || 'IPTV Client';

    const existingConn = activeConns.find(c => c.ip === clientIp && c.channel_id === channel.id);

    if (existingConn) {
      db.pingConnection(existingConn.id);
    } else {
      // User is starting a new channel. 
      // Auto-disconnect their previous channel on the SAME device (IP) to prevent blocking them
      const sameDeviceConns = activeConns.filter(c => c.ip === clientIp);
      if (sameDeviceConns.length > 0) {
        sameDeviceConns.forEach(c => db.terminateConnection(c.id));
      }

      // Re-fetch active connections after termination
      let currentConns = db.getActiveConnections().filter(c => c.user_id === user.id);

      // If they still exceed the limit (e.g. from a different IP or multiple devices), 
      // instead of rejecting, we kick the oldest connections to make room for this new one.
      if (currentConns.length >= maxAllowed) {
        // Sort by started_at ascending (oldest first)
        currentConns.sort((a, b) => new Date(a.started_at).getTime() - new Date(b.started_at).getTime());
        
        // Terminate as many as needed so we have (maxAllowed - 1) left before adding the new one
        const excessCount = (currentConns.length - maxAllowed) + 1;
        for (let i = 0; i < excessCount; i++) {
          const oldest = currentConns[i];
          db.terminateConnection(oldest.id);
        }
        
        // Add a notification about this
        db.addNotification({
          type: 'max_connections_exceeded',
          title: `تحديث الأجهزة المتصلة: ${user.username}`,
          message: `تم فصل الجهاز الأقدم للمستخدم للسماح بالاتصال الجديد (الحد الأقصى: ${maxAllowed}).`,
          user_id: user.id
        });
      }

      db.recordConnection({
        user_id: user.id,
        username: user.username,
        channel_id: channel.id,
        channel_name: channel.name,
        ip: clientIp,
        user_agent: userAgent
      });
    }

    // Update user last activity
    db.updateUser(user.id, { last_activity: new Date().toISOString() });

    // Stream Delivery: Proxy M3U8 or Redirect with CORS
    const isDirectRedirect = req.query.direct === '1' || req.query.redirect === '1';

    if (isDirectRedirect || channel.stream_type === 'HTTP' || channel.stream_url.endsWith('.mp4')) {
      res.header('Access-Control-Allow-Origin', '*');
      return res.redirect(302, channel.stream_url);
    }

    // For HLS .m3u8: Fetch manifest and rewrite relative paths to absolute URLs so all players & web browsers can play without CORS issue
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const upstreamRes = await fetch(channel.stream_url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VLC/3.0.18',
          'Accept': '*/*'
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (upstreamRes.ok) {
        const manifestText = await upstreamRes.text();
        const baseUrlObj = new URL(channel.stream_url);
        const basePath = channel.stream_url.substring(0, channel.stream_url.lastIndexOf('/') + 1);

        // Resolve relative URLs in M3U8
        const rewritten = manifestText.split('\n').map(line => {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) return line;
          if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
          if (trimmed.startsWith('/')) {
            return `${baseUrlObj.origin}${trimmed}`;
          }
          return `${basePath}${trimmed}`;
        }).join('\n');

        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        return res.send(rewritten);
      }
    } catch (e) {
      console.warn(`[Stream Proxy] Fetch failed for ${channel.name}, falling back to 302 redirect:`, e);
    }

    // Fallback to 302 redirect
    res.header('Access-Control-Allow-Origin', '*');
    return res.redirect(302, channel.stream_url);
  };

  // Live Stream Dispatcher Endpoints
  app.get('/live/:username/:password/:streamId', handleLiveStream);
  app.get('/stream/:username/:password/:streamId', handleLiveStream);
  app.get('/play/:username/:password/:streamId', handleLiveStream);

  // Dedicated Web Player Stream Proxy Endpoint (bypasses browser CORS for embedded players)
  app.get('/api/stream-proxy', async (req, res) => {
    const streamUrl = req.query.url as string;
    if (!streamUrl) {
      return res.status(400).send('Stream URL is required');
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const upstreamRes = await fetch(streamUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': '*/*',
          'Referer': streamUrl
        }
      });

      clearTimeout(timeoutId);

      if (!upstreamRes.ok) {
        return res.status(upstreamRes.status).send(`Upstream stream returned HTTP ${upstreamRes.status}`);
      }

      const contentType = upstreamRes.headers.get('content-type') || 'application/vnd.apple.mpegurl';
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

      const isM3U8 = contentType.toLowerCase().includes('mpegurl') || 
                     contentType.toLowerCase().includes('application/x-mpegurl') || 
                     contentType.toLowerCase().includes('application/vnd.apple.mpegurl') ||
                     streamUrl.toLowerCase().includes('.m3u8');

      if (isM3U8) {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        const text = await upstreamRes.text();
        const baseUrlObj = new URL(streamUrl);
        const basePath = streamUrl.substring(0, streamUrl.lastIndexOf('/') + 1);

        const rewritten = text.split('\n').map(line => {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) {
            // Check for URI in tags like #EXT-X-KEY:METHOD=...,URI="..."
            if (trimmed.startsWith('#EXT-X-KEY') && trimmed.includes('URI="')) {
              return trimmed.replace(/URI="([^"]+)"/, (match, uri) => {
                let absUri = uri;
                if (!uri.startsWith('http://') && !uri.startsWith('https://')) {
                  absUri = uri.startsWith('/') ? `${baseUrlObj.origin}${uri}` : `${basePath}${uri}`;
                }
                return `URI="/api/stream-proxy?url=${encodeURIComponent(absUri)}"`;
              });
            }
            return line;
          }

          let absoluteTarget = trimmed;
          if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
            absoluteTarget = trimmed.startsWith('/') ? `${baseUrlObj.origin}${trimmed}` : `${basePath}${trimmed}`;
          }

          // Route all sub-manifests and TS chunks through the proxy to bypass any CORS restrictions
          return `/api/stream-proxy?url=${encodeURIComponent(absoluteTarget)}`;
        }).join('\n');

        return res.send(rewritten);
      }

      // For TS video chunks or binary streams:
      res.setHeader('Content-Type', contentType);
      const arrayBuffer = await upstreamRes.arrayBuffer();
      return res.send(Buffer.from(arrayBuffer));
    } catch (e: any) {
      console.warn(`[Stream Proxy Error for ${streamUrl}]:`, e.message);
      return res.status(502).json({ error: 'تعذر تحميل بث القناة من المصدر الخارجي', details: e.message });
    }
  });

  // -------------------------------------------------------------
  // 2. ADMIN AUTHENTICATION & DASHBOARD STATS
  // -------------------------------------------------------------

  app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'اسم المستخدم وكلمة المرور مطلوبة' });
    }

    const admin = db.getAdmin();
    if (admin.username.toLowerCase() === username.toLowerCase() && db.verifyAdminPassword(password)) {
      db.updateAdmin({ last_login: new Date().toISOString() });
      db.logAdminAction(admin.username, 'ADMIN_LOGIN', 'admin', admin.id, 'تسجيل دخول ناجح للوحة التحكم', req.ip);

      return res.json({
        success: true,
        token: 'adm_' + generateToken(32),
        admin: {
          id: admin.id,
          username: admin.username,
          role: admin.role,
          created_at: admin.created_at,
          last_login: admin.last_login
        }
      });
    }

    return res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
  });

  app.post('/api/admin/change-password', (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!db.verifyAdminPassword(currentPassword)) {
      return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' });
    }

    db.setAdminPassword(newPassword);
    db.logAdminAction('admin', 'PASSWORD_CHANGE', 'admin', 'admin_root', 'تم تغيير كلمة مرور المدير');
    return res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  });

  app.get('/api/admin/stats', (req, res) => {
    const users = db.getUsers();
    const channels = db.getChannels();
    const activeConns = db.getActiveConnections();
    const playlists = db.getPlaylists();
    const categories = db.getCategories();
    const notifications = db.getNotifications();

    const activeUsers = users.filter(u => u.status === 'active');
    const expiredUsers = users.filter(u => u.status === 'expired');
    const disabledUsers = users.filter(u => u.status === 'disabled');

    const onlineChannels = channels.filter(c => c.is_active && c.status === 'ONLINE');
    const offlineChannels = channels.filter(c => c.is_active && c.status === 'OFFLINE');
    const errorChannels = channels.filter(c => c.is_active && c.status === 'ERROR');

    const unreadNotifications = notifications.filter(n => !n.read).length;

    // Calculate category distribution
    const categoryStats = categories.map(cat => {
      const catChannels = channels.filter(ch => ch.category_id === cat.id);
      return {
        id: cat.id,
        name_ar: cat.name_ar,
        name_en: cat.name_en,
        color: cat.color,
        channelCount: catChannels.length,
        onlineCount: catChannels.filter(c => c.status === 'ONLINE').length
      };
    });

    // Average response time of online channels
    const responseTimes = channels.filter(c => c.status === 'ONLINE' && c.response_time_ms).map(c => c.response_time_ms!);
    const avgResponseTime = responseTimes.length > 0
      ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
      : 0;

    return res.json({
      totalUsers: users.length,
      activeUsers: activeUsers.length,
      expiredUsers: expiredUsers.length,
      disabledUsers: disabledUsers.length,
      totalChannels: channels.length,
      onlineChannels: onlineChannels.length,
      offlineChannels: offlineChannels.length,
      errorChannels: errorChannels.length,
      activePlaylists: playlists.filter(p => p.is_active).length,
      activeConnections: activeConns.length,
      avgResponseTime,
      unreadNotifications,
      categoryStats
    });
  });

  // -------------------------------------------------------------
  // 3. CHANNELS API
  // -------------------------------------------------------------

  app.get('/api/channels', (req, res) => {
    const channels = db.getChannels();
    return res.json(channels);
  });

  app.post('/api/channels', async (req, res) => {
    const { name, category_id, country, language, logo_url, stream_url, stream_type, resolution, order, is_active, notes } = req.body;

    if (!name || !stream_url || !category_id) {
      return res.status(400).json({ error: 'اسم القناة ورابط البث والتصنيف حقول مطلوبة' });
    }

    const channel = db.addChannel({
      name,
      category_id,
      country: country || 'International',
      language: language || 'Arabic',
      logo_url: logo_url || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=120&auto=format&fit=crop&q=80',
      stream_url,
      stream_type: stream_type || 'HLS',
      resolution: resolution || '1080p FHD',
      order: Number(order) || (db.getChannels().length + 1),
      is_active: is_active !== false,
      notes: notes || ''
    });

    db.logAdminAction('admin', 'CHANNEL_CREATE', 'channel', channel.id, `إضافة قناة جديدة: ${channel.name}`);

    // Trigger immediate health test asynchronously
    streamMonitor.checkSingleStream(channel).catch(console.error);

    return res.status(201).json(channel);
  });

  app.put('/api/channels/:id', (req, res) => {
    const { id } = req.params;
    const channel = db.updateChannel(id, req.body);
    if (!channel) {
      return res.status(404).json({ error: 'القناة غير موجودة' });
    }
    db.logAdminAction('admin', 'CHANNEL_UPDATE', 'channel', id, `تعديل بيانات القناة: ${channel.name}`);
    return res.json(channel);
  });

  app.delete('/api/channels/:id', (req, res) => {
    const { id } = req.params;
    const channel = db.getChannel(id);
    const success = db.deleteChannel(id);
    if (!success) {
      return res.status(404).json({ error: 'القناة غير موجودة' });
    }
    db.logAdminAction('admin', 'CHANNEL_DELETE', 'channel', id, `حذف القناة: ${channel?.name || id}`);
    return res.json({ success: true });
  });

  app.post('/api/channels/:id/toggle', (req, res) => {
    const { id } = req.params;
    const channel = db.getChannel(id);
    if (!channel) {
      return res.status(404).json({ error: 'القناة غير موجودة' });
    }
    const updated = db.updateChannel(id, { is_active: !channel.is_active });
    db.logAdminAction('admin', 'CHANNEL_TOGGLE', 'channel', id, `تغيير حالة تفعيل القناة: ${channel.name} إلى ${updated?.is_active ? 'مفعلة' : 'معطلة'}`);
    return res.json(updated);
  });

  app.post('/api/channels/:id/check', async (req, res) => {
    const { id } = req.params;
    const channel = db.getChannel(id);
    if (!channel) {
      return res.status(404).json({ error: 'القناة غير موجودة' });
    }
    const result = await streamMonitor.checkSingleStream(channel);
    const updatedChannel = db.getChannel(id);
    return res.json({ result, channel: updatedChannel });
  });

  app.post('/api/channels/check-all', async (req, res) => {
    const results = await streamMonitor.checkAllStreams();
    return res.json(results);
  });

  // -------------------------------------------------------------
  // 3.5. EXTERNAL IPTV SERVER IMPORT API (M3U & XTREAM CODES)
  // -------------------------------------------------------------

  // Preview / Fetch channels from M3U URL or raw text
  app.post('/api/import/preview-m3u', async (req, res) => {
    try {
      const { url, m3u_text } = req.body;
      if (m3u_text && typeof m3u_text === 'string' && m3u_text.trim().length > 0) {
        const result = parseM3UPlaylist(m3u_text);
        return res.json(result);
      }
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'يرجى إدخال رابط M3U صحيح أو لصق نص القائمة' });
      }
      const result = await fetchAndParseM3U(url.trim());
      return res.json(result);
    } catch (err: any) {
      console.error('Error previewing M3U:', err);
      return res.status(400).json({ error: err.message || 'فشل تحميل وتحليل رابط M3U' });
    }
  });

  // Preview / Fetch channels from Xtream Codes Server
  app.post('/api/import/preview-xtream', async (req, res) => {
    try {
      const { host, username, password } = req.body;
      if (!host || !username || !password) {
        return res.status(400).json({ error: 'يرجى إدخال جميع بيانات سيرفر إكستريم (رابط السيرفر، اسم المستخدم، وكلمة المرور)' });
      }
      const result = await fetchXtreamChannels(host, username, password);
      return res.json(result);
    } catch (err: any) {
      console.error('Error previewing Xtream:', err);
      return res.status(400).json({ error: err.message || 'فشل الاتصال بسيرفر إكستريم كودز' });
    }
  });

  // Batch import selected channels into database
  app.post('/api/import/batch-add', async (req, res) => {
    try {
      const {
        channels,
        auto_create_categories = true,
        default_category_id,
        default_resolution,
        default_country,
        default_language,
        is_active = true
      } = req.body;

      if (!Array.isArray(channels) || channels.length === 0) {
        return res.status(400).json({ error: 'لم يتم تحديد أي قنوات للاستيراد' });
      }

      const existingCategories = db.getCategories();
      const categoryNameToIdMap = new Map<string, string>();
      existingCategories.forEach(c => {
        if (c.name_ar) categoryNameToIdMap.set(c.name_ar.toLowerCase().trim(), c.id);
        if (c.name_en) categoryNameToIdMap.set(c.name_en.toLowerCase().trim(), c.id);
      });

      const categoryColors = ['#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#06B6D4', '#EF4444', '#6366F1', '#14B8A6'];
      let newCategoriesCreated = 0;

      // Helper to resolve or auto-create category
      const resolveCategoryId = (catName: string, targetId?: string): string => {
        if (targetId && existingCategories.some(c => c.id === targetId)) {
          return targetId;
        }
        if (default_category_id && existingCategories.some(c => c.id === default_category_id)) {
          return default_category_id;
        }

        const cleanName = (catName || 'قنوات عامة').trim();
        const lower = cleanName.toLowerCase();
        if (categoryNameToIdMap.has(lower)) {
          return categoryNameToIdMap.get(lower)!;
        }

        if (auto_create_categories) {
          const randomColor = categoryColors[Math.floor(Math.random() * categoryColors.length)];
          const createdCat = db.addCategory({
            name_ar: cleanName,
            name_en: cleanName,
            icon: 'Tv',
            color: randomColor,
            order: db.getCategories().length + 1,
            is_active: true
          });
          categoryNameToIdMap.set(lower, createdCat.id);
          newCategoriesCreated++;
          return createdCat.id;
        }

        const fallback = db.getCategories()[0];
        return fallback ? fallback.id : 'cat_general';
      };

      let importedCount = 0;
      const currentOrderBase = db.getChannels().length;
      const channelsToAdd: any[] = [];

      for (let i = 0; i < channels.length; i++) {
        const item = channels[i];
        if (!item.name || !item.stream_url) continue;

        const categoryId = resolveCategoryId(item.category_name, item.target_category_id);

        channelsToAdd.push({
          name: item.name.trim(),
          category_id: categoryId,
          country: item.country || default_country || 'Arabic / MENA',
          language: item.language || default_language || 'Arabic',
          logo_url: item.logo_url || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=120&auto=format&fit=crop&q=80',
          stream_url: item.stream_url.trim(),
          stream_type: item.stream_type || 'HLS',
          resolution: item.resolution || default_resolution || '1080p FHD',
          order: currentOrderBase + i + 1,
          is_active: item.is_active !== undefined ? item.is_active : (is_active !== false),
          notes: `مستوردة من سيرفر IPTV (${item.category_name || 'عام'})`
        });
      }

      if (channelsToAdd.length > 0) {
        db.addChannelsBatch(channelsToAdd);
        importedCount = channelsToAdd.length;
      }

      db.logAdminAction('admin', 'IMPORT_CHANNELS', 'channel', 'batch', `تم استيراد ${importedCount} قناة وتوليد ${newCategoriesCreated} تصنيف جديد.`);

      // Add notification for admin
      db.addNotification({
        type: 'system',
        title: 'اكتمل استيراد القنوات',
        message: `تمت إضافة ${importedCount} قناة جديدة بنجاح إلى منصة البث وتحديث الأقسام.`
      });

      return res.json({
        success: true,
        imported_count: importedCount,
        categories_created: newCategoriesCreated,
        message: `تم استيراد ${importedCount} قناة بنجاح وحفظها نهائياً!`
      });
    } catch (err: any) {
      console.error('Error batch importing channels:', err);
      return res.status(500).json({ error: err.message || 'فشل استيراد القنوات إلى قاعدة البيانات' });
    }
  });

  // Batch delete channels
  app.post('/api/channels/delete-batch', (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'لم يتم تحديد أي قنوات للحذف' });
    }
    const deletedCount = db.deleteChannelsBatch(ids);
    db.logAdminAction('admin', 'CHANNELS_BATCH_DELETE', 'channel', 'batch', `حذف جماعي لـ ${deletedCount} قناة`);
    return res.json({ success: true, count: deletedCount });
  });

  // Clear all channels
  app.post('/api/channels/clear-all', (req, res) => {
    const count = db.clearAllChannels();
    db.logAdminAction('admin', 'CHANNELS_CLEAR_ALL', 'channel', 'all', `حذف جميع القنوات (${count} قناة) نهائياً`);
    return res.json({ success: true, count });
  });

  // -------------------------------------------------------------
  // 3.8. DATABASE BACKUP, RESTORE & AUTO-SYNC API
  // -------------------------------------------------------------

  app.get('/api/database/export', (req, res) => {
    const exportData = db.exportFullDatabase();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="iptv_backup_${new Date().toISOString().slice(0, 10)}.json"`);
    return res.json(exportData);
  });

  app.post('/api/database/import', (req, res) => {
    const importedData = req.body;
    if (!importedData || typeof importedData !== 'object') {
      return res.status(400).json({ error: 'ملف النسخة الاحتياطية غير صالح' });
    }
    const success = db.importFullDatabase(importedData);
    if (!success) {
      return res.status(400).json({ error: 'فشل استعادة النسخة الاحتياطية' });
    }
    db.logAdminAction('admin', 'DB_RESTORE', 'system', 'database', 'استعادة قاعدة البيانات من نسخة احتياطية');
    return res.json({ success: true, message: 'تمت استعادة قاعدة البيانات وتحديث كافة القنوات والمستخدمين بنجاح!' });
  });

  app.post('/api/database/sync', (req, res) => {
    const syncData = req.body;
    const result = db.syncWithClient(syncData);
    return res.json({ success: true, ...result });
  });

  // -------------------------------------------------------------
  // 4. CATEGORIES API
  // -------------------------------------------------------------

  app.get('/api/categories', (req, res) => {
    return res.json(db.getCategories());
  });

  app.post('/api/categories', (req, res) => {
    const { name_ar, name_en, icon, color, order, is_active } = req.body;
    if (!name_ar) {
      return res.status(400).json({ error: 'اسم التصنيف مطلوب' });
    }
    const cat = db.addCategory({
      name_ar,
      name_en: name_en || name_ar,
      icon: icon || 'Layers',
      color: color || '#3B82F6',
      order: Number(order) || (db.getCategories().length + 1),
      is_active: is_active !== false
    });
    db.logAdminAction('admin', 'CATEGORY_CREATE', 'category', cat.id, `إضافة تصنيف: ${cat.name_ar}`);
    return res.status(201).json(cat);
  });

  app.put('/api/categories/:id', (req, res) => {
    const { id } = req.params;
    const cat = db.updateCategory(id, req.body);
    if (!cat) return res.status(404).json({ error: 'التصنيف غير موجود' });
    db.logAdminAction('admin', 'CATEGORY_UPDATE', 'category', id, `تعديل تصنيف: ${cat.name_ar}`);
    return res.json(cat);
  });

  app.delete('/api/categories/:id', (req, res) => {
    const { id } = req.params;
    const success = db.deleteCategory(id);
    if (!success) return res.status(404).json({ error: 'التصنيف غير موجود' });
    db.logAdminAction('admin', 'CATEGORY_DELETE', 'category', id, 'حذف تصنيف');
    return res.json({ success: true });
  });

  // -------------------------------------------------------------
  // 5. PLAYLISTS & PACKAGES API
  // -------------------------------------------------------------

  app.get('/api/playlists', (req, res) => {
    return res.json(db.getPlaylists());
  });

  app.post('/api/playlists', (req, res) => {
    const { name, description, channel_ids, is_active } = req.body;
    if (!name) return res.status(400).json({ error: 'اسم الباقة مطلوب' });
    const pl = db.addPlaylist({
      name,
      description: description || '',
      channel_ids: channel_ids || [],
      is_active: is_active !== false
    });
    db.logAdminAction('admin', 'PLAYLIST_CREATE', 'playlist', pl.id, `إنشاء باقة: ${pl.name}`);
    return res.status(201).json(pl);
  });

  app.put('/api/playlists/:id', (req, res) => {
    const { id } = req.params;
    const pl = db.updatePlaylist(id, req.body);
    if (!pl) return res.status(404).json({ error: 'الباقة غير موجودة' });
    db.logAdminAction('admin', 'PLAYLIST_UPDATE', 'playlist', id, `تعديل باقة: ${pl.name}`);
    return res.json(pl);
  });

  app.delete('/api/playlists/:id', (req, res) => {
    const { id } = req.params;
    const success = db.deletePlaylist(id);
    if (!success) return res.status(404).json({ error: 'الباقة غير موجودة' });
    db.logAdminAction('admin', 'PLAYLIST_DELETE', 'playlist', id, 'حذف باقة');
    return res.json({ success: true });
  });

  // -------------------------------------------------------------
  // 6. SUBSCRIBER USERS & SUBSCRIPTION MANAGEMENT
  // -------------------------------------------------------------

  app.get('/api/users', (req, res) => {
    const users = db.getUsers();
    const activeConns = db.getActiveConnections();
    const baseUrl = getBaseUrl(req);

    const enriched = users.map(u => {
      const userConns = activeConns.filter(c => c.user_id === u.id);
      return {
        ...u,
        active_connections_count: userConns.length,
        playlist_m3u_url: `${baseUrl}/get.php?username=${encodeURIComponent(u.username)}&password=${encodeURIComponent(u.password)}&type=m3u_plus&output=m3u8`,
        direct_m3u_url: `${baseUrl}/playlist/${encodeURIComponent(u.username)}/${encodeURIComponent(u.password)}.m3u`,
        server_host: baseUrl
      };
    });

    return res.json(enriched);
  });

  app.post('/api/users', (req, res) => {
    const {
      username,
      password,
      duration_days,
      start_date,
      expire_date,
      allowed_devices,
      allowed_category_ids,
      allowed_channel_ids,
      allowed_playlist_ids,
      notes
    } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'اسم المستخدم وكلمة المرور مطلوبة' });
    }

    const existing = db.getUserByUsername(username);
    if (existing) {
      return res.status(400).json({ error: 'اسم المستخدم مسجل مسبقاً، يرجى اختيار اسم آخر' });
    }

    const now = new Date();
    const startDate = start_date || now.toISOString();
    let expireDate = expire_date;

    if (!expireDate) {
      const days = Number(duration_days) || 30;
      expireDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
    }

    const user = db.addUser({
      username: username.trim(),
      password: password.trim(),
      status: 'active',
      start_date: startDate,
      expire_date: expireDate,
      allowed_devices: Math.max(1, Number(allowed_devices) || 1),
      allowed_category_ids: allowed_category_ids || [],
      allowed_channel_ids: allowed_channel_ids || [],
      allowed_playlist_ids: allowed_playlist_ids || [],
      notes: notes || '',
      created_by: 'admin'
    });

    db.logAdminAction('admin', 'USER_CREATE', 'user', user.id, `إنشاء حساب مستخدم جديد: ${user.username} (أجهزة: ${user.allowed_devices})`);

    const baseUrl = getBaseUrl(req);
    return res.status(201).json({
      ...user,
      playlist_m3u_url: `${baseUrl}/get.php?username=${encodeURIComponent(user.username)}&password=${encodeURIComponent(user.password)}&type=m3u_plus&output=m3u8`,
      direct_m3u_url: `${baseUrl}/playlist/${encodeURIComponent(user.username)}/${encodeURIComponent(user.password)}.m3u`,
      server_host: baseUrl
    });
  });

  app.put('/api/users/:id', (req, res) => {
    const { id } = req.params;
    const user = db.updateUser(id, req.body);
    if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
    db.logAdminAction('admin', 'USER_UPDATE', 'user', id, `تعديل بيانات المستخدم: ${user.username}`);
    return res.json(user);
  });

  app.delete('/api/users/:id', (req, res) => {
    const { id } = req.params;
    const user = db.getUser(id);
    const success = db.deleteUser(id);
    if (!success) return res.status(404).json({ error: 'المستخدم غير موجود' });
    db.logAdminAction('admin', 'USER_DELETE', 'user', id, `حذف حساب المستخدم: ${user?.username || id}`);
    return res.json({ success: true });
  });

  app.post('/api/users/:id/renew', (req, res) => {
    const { id } = req.params;
    const { days } = req.body;
    const renewalDays = Number(days) || 30;
    const user = db.renewUser(id, renewalDays);
    if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
    db.logAdminAction('admin', 'USER_RENEW', 'user', id, `تجديد اشتراك المستخدم: ${user.username} لمدّة +${renewalDays} يوم`);
    return res.json(user);
  });

  app.post('/api/users/:id/toggle-status', (req, res) => {
    const { id } = req.params;
    const user = db.getUser(id);
    if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
    const newStatus = user.status === 'active' ? 'disabled' : 'active';
    const updated = db.updateUser(id, { status: newStatus });
    db.logAdminAction('admin', 'USER_TOGGLE', 'user', id, `تغيير حالة المستخدم ${user.username} إلى ${newStatus}`);
    return res.json(updated);
  });

  // -------------------------------------------------------------
  // 7. ACTIVE CONNECTIONS & DEVICES
  // -------------------------------------------------------------

  app.get('/api/connections', (req, res) => {
    return res.json(db.getActiveConnections());
  });

  app.delete('/api/connections/:id', (req, res) => {
    const { id } = req.params;
    const success = db.terminateConnection(id);
    if (!success) return res.status(404).json({ error: 'الاتصال غير موجود' });
    db.logAdminAction('admin', 'CONNECTION_KILL', 'connection', id, 'قطع اتصال جلسة بث');
    return res.json({ success: true });
  });

  // -------------------------------------------------------------
  // 8. MONITORING, NOTIFICATIONS & LOGS
  // -------------------------------------------------------------

  app.get('/api/monitoring/logs', (req, res) => {
    const limit = Number(req.query.limit) || 100;
    return res.json(db.getMonitoringLogs(limit));
  });

  app.get('/api/notifications', (req, res) => {
    return res.json(db.getNotifications());
  });

  app.put('/api/notifications/:id/read', (req, res) => {
    const { id } = req.params;
    db.markNotificationAsRead(id);
    return res.json({ success: true });
  });

  app.post('/api/notifications/read-all', (req, res) => {
    db.markAllNotificationsAsRead();
    return res.json({ success: true });
  });

  app.delete('/api/notifications', (req, res) => {
    db.clearAllNotifications();
    return res.json({ success: true });
  });

  app.get('/api/admin-logs', (req, res) => {
    return res.json(db.getAdminLogs(100));
  });

  // -------------------------------------------------------------
  // 9. SUBSCRIBER SELF-SERVICE PORTAL API
  // -------------------------------------------------------------

  app.post('/api/subscriber/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور' });
    }

    const user = db.getUserByUsername(username);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
    }

    const baseUrl = getBaseUrl(req);
    const allowedChannels = playlistService.getUserAllowedChannels(user);
    const activeConns = db.getActiveConnections().filter(c => c.user_id === user.id);

    return res.json({
      user: {
        id: user.id,
        username: user.username,
        password: user.password,
        status: user.status,
        start_date: user.start_date,
        expire_date: user.expire_date,
        allowed_devices: user.allowed_devices,
        active_connections_count: activeConns.length,
        notes: user.notes
      },
      server: {
        host: baseUrl,
        port: baseUrl.startsWith('https') ? '443' : '80',
        protocol: baseUrl.startsWith('https') ? 'https' : 'http'
      },
      playlist: {
        m3u_url: `${baseUrl}/get.php?username=${encodeURIComponent(user.username)}&password=${encodeURIComponent(user.password)}&type=m3u_plus&output=m3u8`,
        direct_m3u_url: `${baseUrl}/playlist/${encodeURIComponent(user.username)}/${encodeURIComponent(user.password)}.m3u`,
        xtream_host: baseUrl,
        xtream_user: user.username,
        xtream_pass: user.password
      },
      channels: allowedChannels.map(ch => ({
        id: ch.id,
        name: ch.name,
        category_id: ch.category_id,
        country: ch.country,
        language: ch.language,
        logo_url: ch.logo_url,
        resolution: ch.resolution,
        status: ch.status,
        stream_url: `${baseUrl}/live/${encodeURIComponent(user.username)}/${encodeURIComponent(user.password)}/${ch.id}.m3u8`
      }))
    });
  });

  app.post('/api/subscriber/change-password', (req, res) => {
    const { username, current_password, new_password } = req.body;
    if (!username || !current_password || !new_password) {
      return res.status(400).json({ error: 'يرجى إدخال جميع الحقول المطلوبة' });
    }
    if (new_password.length < 4) {
      return res.status(400).json({ error: 'كلمة المرور يجب ألا تقل عن 4 خانات' });
    }

    const user = db.getUserByUsername(username);
    if (!user || user.password !== current_password) {
      return res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة' });
    }

    const updated = db.updateUser(user.id, { password: new_password });
    if (!updated) return res.status(500).json({ error: 'فشل تغيير كلمة المرور' });

    db.logAdminAction(user.username, 'SUBSCRIBER_PASS_CHANGE', 'user', user.id, `المشترك ${user.username} قام بتغيير كلمة مروره`);
    return res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' });
  });

  app.post('/api/subscriber/reset-connections', (req, res) => {
    const { username, password } = req.body;
    const user = db.getUserByUsername(username);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'بيانات الحساب غير صحيحة' });
    }

    const userConns = db.getActiveConnections().filter(c => c.user_id === user.id);
    userConns.forEach(c => db.terminateConnection(c.id));

    return res.json({ success: true, closed_count: userConns.length });
  });

  // -------------------------------------------------------------
  // 10. SERVER CONFIGURATION & DEMO RESET
  // -------------------------------------------------------------

  app.get('/api/settings', (req, res) => {
    const config = db.getServerConfig();
    const baseUrl = getBaseUrl(req);
    return res.json({ ...config, current_base_url: baseUrl });
  });

  app.put('/api/settings', (req, res) => {
    const config = db.updateServerConfig(req.body);
    streamMonitor.startAutoMonitoring(); // Refresh monitor interval if changed
    db.logAdminAction('admin', 'CONFIG_UPDATE', 'system', 'config', 'تحديث إعدادات السيرفر');
    return res.json(config);
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // -------------------------------------------------------------
  // VITE MIDDLEWARE SETUP
  // -------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IPTV Management Server running on port ${PORT}`);
  });
}

startServer();
