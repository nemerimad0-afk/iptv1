import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Tv, 
  Play, 
  LogIn, 
  Lock, 
  User, 
  Search, 
  Sparkles, 
  Layers, 
  Globe, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Volume2, 
  Copy, 
  Check, 
  Download, 
  Key, 
  ShieldCheck, 
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Monitor,
  Activity,
  LogOut,
  Maximize2,
  Star,
  RefreshCw,
  Eye,
  EyeOff,
  Radio,
  Calendar,
  Smartphone,
  Shield,
  Zap,
  Info,
  Sliders,
  HelpCircle,
  Clock
} from 'lucide-react';
import { Channel, Category } from '../types';
import { api } from '../services/api';

interface StandaloneSubscriberPortalProps {}

export const StandaloneSubscriberPortal: React.FC<StandaloneSubscriberPortalProps> = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Active view tab inside subscriber portal
  const [activeTab, setActiveTab] = useState<'player' | 'credentials' | 'account'>('player');

  // Portal State
  const [userData, setUserData] = useState<any>(null);
  const [serverInfo, setServerInfo] = useState<any>(null);
  const [playlistInfo, setPlaylistInfo] = useState<any>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [aspectRatio, setAspectRatio] = useState<'16/9' | '4/3' | 'auto'>('16/9');
  const [playerKey, setPlayerKey] = useState<number>(1);

  // Change password state
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [passMessage, setPassMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [disconnectMsg, setDisconnectMsg] = useState<string | null>(null);

  // Load favorites & session on mount
  useEffect(() => {
    try {
      const savedFavs = localStorage.getItem('iptv_subscriber_favorites');
      if (savedFavs) {
        setFavorites(JSON.parse(savedFavs));
      }
    } catch (e) {}

    const savedUser = localStorage.getItem('iptv_subscriber_user');
    const savedPass = localStorage.getItem('iptv_subscriber_pass');
    if (savedUser && savedPass) {
      performLogin(savedUser, savedPass, false);
    }
  }, []);

  const toggleFavorite = (channelId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavorites(prev => {
      let updated: string[];
      if (prev.includes(channelId)) {
        updated = prev.filter(id => id !== channelId);
      } else {
        updated = [...prev, channelId];
      }
      localStorage.setItem('iptv_subscriber_favorites', JSON.stringify(updated));
      return updated;
    });
  };

  const performLogin = async (u: string, p: string, save = true) => {
    setIsLoading(true);
    setLoginError('');
    try {
      const res = await api.loginSubscriber(u, p);
      setUserData(res.user);
      setServerInfo(res.server);
      setPlaylistInfo(res.playlist);
      setChannels(res.channels as Channel[]);
      setIsLoggedIn(true);

      if (save) {
        localStorage.setItem('iptv_subscriber_user', u);
        localStorage.setItem('iptv_subscriber_pass', p);
      }

      // Fetch categories
      api.getCategories().then(setCategories).catch(() => {});

      if (res.channels && res.channels.length > 0) {
        setActiveChannel(res.channels[0] as Channel);
      }
    } catch (err: any) {
      setLoginError(err.message || 'اسم المستخدم أو كلمة المرور غير صحيحة');
      localStorage.removeItem('iptv_subscriber_user');
      localStorage.removeItem('iptv_subscriber_pass');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setLoginError('يرجى كتابة اسم المستخدم وكلمة المرور');
      return;
    }
    performLogin(username.trim(), password.trim(), true);
  };

  const handleLogout = () => {
    localStorage.removeItem('iptv_subscriber_user');
    localStorage.removeItem('iptv_subscriber_pass');
    setIsLoggedIn(false);
    setUserData(null);
    setActiveChannel(null);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownloadM3U = () => {
    if (!playlistInfo?.m3u_url) return;
    const element = document.createElement('a');
    element.setAttribute('href', playlistInfo.m3u_url);
    element.setAttribute('download', `${userData?.username || 'playlist'}.m3u8`);
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMessage(null);
    if (!currentPass || !newPass || !confirmNewPass) {
      setPassMessage({ type: 'error', text: 'يرجى ملء جميع الحقول' });
      return;
    }
    if (newPass !== confirmNewPass) {
      setPassMessage({ type: 'error', text: 'كلمة المرور الجديدة غير متطابقة مع التأكيد' });
      return;
    }
    if (newPass.length < 4) {
      setPassMessage({ type: 'error', text: 'كلمة المرور يجب أن لا تقل عن 4 خانات' });
      return;
    }

    setIsChangingPass(true);
    try {
      await api.changeSubscriberPassword(userData.username, currentPass, newPass);
      setPassMessage({ type: 'success', text: 'تم تغيير كلمة المرور بنجاح! تم تحديث الجلسة' });
      localStorage.setItem('iptv_subscriber_pass', newPass);
      setCurrentPass('');
      setNewPass('');
      setConfirmNewPass('');
      // Reload session
      performLogin(userData.username, newPass, true);
    } catch (err: any) {
      setPassMessage({ type: 'error', text: err.message || 'فشل تغيير كلمة المرور' });
    } finally {
      setIsChangingPass(false);
    }
  };

  const handleDisconnectAll = async () => {
    setIsDisconnecting(true);
    setDisconnectMsg(null);
    try {
      const res = await api.resetSubscriberConnections(userData.username, userData.password || localStorage.getItem('iptv_subscriber_pass') || '');
      setDisconnectMsg(`تم تحرير كافة الاتصالات بنجاح (تم إغلاق ${res.closed_count} اتصال سابق)`);
      setTimeout(() => setDisconnectMsg(null), 5000);
    } catch (err: any) {
      setDisconnectMsg('فشل تحرير الاتصالات: ' + err.message);
    } finally {
      setIsDisconnecting(false);
    }
  };

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach(c => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredChannels = useMemo(() => {
    return channels.filter(ch => {
      if (!ch) return false;
      if (favoritesOnly && !favorites.includes(ch.id)) return false;
      const matchesCat = selectedCategory === 'ALL' || ch.category_id === selectedCategory;
      const matchesSearch = (ch.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (ch.country && ch.country.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCat && matchesSearch;
    });
  }, [channels, selectedCategory, searchQuery, favoritesOnly, favorites]);

  // Next / Previous Channel Switcher
  const handlePrevChannel = () => {
    if (!activeChannel || filteredChannels.length === 0) return;
    const currentIndex = filteredChannels.findIndex(c => c.id === activeChannel.id);
    if (currentIndex > 0) {
      setActiveChannel(filteredChannels[currentIndex - 1]);
    } else {
      setActiveChannel(filteredChannels[filteredChannels.length - 1]);
    }
  };

  const handleNextChannel = () => {
    if (!activeChannel || filteredChannels.length === 0) return;
    const currentIndex = filteredChannels.findIndex(c => c.id === activeChannel.id);
    if (currentIndex >= 0 && currentIndex < filteredChannels.length - 1) {
      setActiveChannel(filteredChannels[currentIndex + 1]);
    } else {
      setActiveChannel(filteredChannels[0]);
    }
  };

  // Remaining days calculation
  const remainingDays = useMemo(() => {
    if (!userData?.expire_date) return null;
    const expire = new Date(userData.expire_date).getTime();
    const now = new Date().getTime();
    const diffDays = Math.ceil((expire - now) / (1000 * 60 * 60 * 24));
    return diffDays;
  }, [userData]);

  // ==========================================
  // 1. SUBSCRIBER LOGIN SCREEN
  // ==========================================
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 selection:bg-cyan-500 selection:text-white" dir="rtl">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-purple-600 shadow-2xl shadow-cyan-500/20 mb-4 border border-cyan-400/30">
            <Tv className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            بوابة المشتركين ومشغل البث السحابي
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
            سجّل الدخول بحساب الاشتراك لمشاهدة القنوات مباشرة من المتصفح والاطلاع على تفاصيل باقتك وروابط التشغيل
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-slate-900/90 backdrop-blur-xl py-8 px-6 sm:px-10 rounded-2xl border border-slate-800 shadow-2xl space-y-6">
            {loginError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  اسم المستخدم (Username)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="user123"
                    className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:outline-hidden focus:border-cyan-500"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  كلمة المرور (Password)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pr-10 pl-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:outline-hidden focus:border-cyan-500"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/20 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>دخول إلى المشغل السحابي</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-800/80 text-center space-y-2">
              <p className="text-[11px] text-slate-500">
                حساب تجريبي للاختبار: <button type="button" onClick={() => { setUsername('user123'); setPassword('password123'); }} className="font-mono text-cyan-400 hover:underline font-bold">user123</button> / <span className="font-mono text-cyan-400 font-bold">password123</span>
              </p>
              <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  بث مباشر فوري
                </span>
                <span className="flex items-center gap-1">
                  <Globe className="w-3 h-3 text-cyan-400" />
                  دعم مشغلات Xtream وM3U
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. LOGGED-IN SUBSCRIBER PORTAL
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500 selection:text-white" dir="rtl">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & User Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-600/20">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white">مشغل البث وبوابة المشتركين</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                {userData?.status === 'active' ? 'اشتراك نشط' : 'حساب فعال'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-2">
              <span>المستخدم: <strong className="text-cyan-300 font-mono">{userData?.username}</strong></span>
              {remainingDays !== null && (
                <span className="text-emerald-400 font-medium">
                  • متبقي: {remainingDays > 0 ? `${remainingDays} يوم` : 'منتهي اليوم'}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('player')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'player'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>مشاهدة القنوات</span>
          </button>

          <button
            onClick={() => setActiveTab('credentials')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'credentials'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>روابط وبيانات الاشتراك</span>
          </button>

          <button
            onClick={() => setActiveTab('account')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'account'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>تفاصيل الحساب</span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-rose-500/30"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-400" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">

        {/* ========================================================= */}
        {/* TAB 1: WEB LIVE PLAYER & CHANNEL EXPLORER */}
        {/* ========================================================= */}
        {activeTab === 'player' && (
          <div className="space-y-6">
            {/* Quick stats ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-600/20 text-cyan-400 flex items-center justify-center shrink-0">
                  <Tv className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">القنوات المتاحة</p>
                  <p className="text-xs font-bold text-white">{channels.length} قناة</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0">
                  <Monitor className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">الأجهزة المسموحة</p>
                  <p className="text-xs font-bold text-white">{userData?.allowed_devices || 1} جهاز متزامن</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">تاريخ انتهاء الاشتراك</p>
                  <p className="text-xs font-bold text-white font-mono">{userData?.expire_date?.slice(0, 10)}</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-600/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">المفضلة لديك</p>
                  <p className="text-xs font-bold text-white">{favorites.length} قناة</p>
                </div>
              </div>
            </div>

            {/* Video Player & Channel Explorer Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Video Player Screen (2 Cols) */}
              <div className="lg:col-span-2 space-y-3">
                <div 
                  className={`w-full rounded-2xl bg-black border border-slate-800 overflow-hidden shadow-2xl relative flex items-center justify-center group ${
                    aspectRatio === '16/9' ? 'aspect-video' : aspectRatio === '4/3' ? 'aspect-4/3' : 'aspect-video'
                  }`}
                >
                  {activeChannel ? (
                    activeChannel.stream_url.endsWith('.mp4') ? (
                      <video
                        key={`${activeChannel.id}-${playerKey}`}
                        src={activeChannel.stream_url}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <iframe
                        key={`${activeChannel.id}-${playerKey}`}
                        src={`https://play.m3u8.dev/?url=${encodeURIComponent(activeChannel.stream_url)}`}
                        title={activeChannel.name}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    )
                  ) : (
                    <div className="text-center text-slate-500 space-y-2">
                      <Tv className="w-12 h-12 mx-auto opacity-30" />
                      <p className="text-xs">اختر قناة من القائمة لبدء المشاهدة المباشرة</p>
                    </div>
                  )}

                  {/* Top overlay badges inside player */}
                  {activeChannel && (
                    <div className="absolute top-3 right-3 flex items-center gap-2 z-10 pointer-events-none">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-900/80 backdrop-blur-md text-emerald-400 border border-emerald-500/30">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        بث مباشر LIVE
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-900/80 backdrop-blur-md text-cyan-300 border border-slate-700">
                        {activeChannel.resolution || '1080p'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Player Toolbar & Active Channel Details */}
                {activeChannel && (
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={activeChannel.logo_url}
                          alt={activeChannel.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover bg-slate-950 border border-slate-800 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-white text-base">{activeChannel.name}</h3>
                            <button
                              onClick={(e) => toggleFavorite(activeChannel.id, e)}
                              className="text-slate-500 hover:text-amber-400 transition cursor-pointer p-1"
                              title="إضافة / إزالة من المفضلة"
                            >
                              <Star className={`w-4 h-4 ${favorites.includes(activeChannel.id) ? 'text-amber-400 fill-amber-400' : ''}`} />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 font-mono">
                            <span className="text-cyan-400 font-bold">{activeChannel.stream_type}</span>
                            <span>•</span>
                            <span>{activeChannel.resolution}</span>
                            <span>•</span>
                            <span>{activeChannel.country || 'عام'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Control buttons: Prev, Next, Reload, Aspect ratio */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handlePrevChannel}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                          title="القناة السابقة"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={handleNextChannel}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                          title="القناة التالية"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPlayerKey(k => k + 1)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                          title="إعادة تحميل البث وتحديث الاتصال"
                        >
                          <RefreshCw className="w-4 h-4 text-cyan-400" />
                        </button>
                        <select
                          value={aspectRatio}
                          onChange={(e: any) => setAspectRatio(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-hidden"
                          title="أبعاد الشاشة"
                        >
                          <option value="16/9">16:9 شاشة عريضة</option>
                          <option value="4/3">4:3 شاشة كلاسيكية</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Channels Selector (1 Col) */}
              <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 flex flex-col h-[600px]">
                <div className="space-y-3 mb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-cyan-400" />
                      <span>دليل القنوات ({filteredChannels.length})</span>
                    </h3>
                    <button
                      onClick={() => setFavoritesOnly(!favoritesOnly)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                        favoritesOnly
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Star className={`w-3 h-3 ${favoritesOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
                      <span>المفضلة</span>
                    </button>
                  </div>

                  {/* Search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث عن قناة أو دولة..."
                      className="w-full pl-3 pr-8 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-500"
                    />
                  </div>

                  {/* Category Filter */}
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-hidden focus:border-cyan-500"
                  >
                    <option value="ALL">جميع التصنيفات ({categories.length})</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name_ar}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Channels Scrollable List */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {filteredChannels.length === 0 ? (
                    <div className="text-center py-12 text-slate-500 text-xs">
                      {favoritesOnly ? 'لا توجد قنوات في المفضلة بعد. انقر على أيقونة النجمة بجانب أي قناة لإضافتها.' : 'لا توجد قنوات تطابق البحث الحالي'}
                    </div>
                  ) : (
                    filteredChannels.map(ch => {
                      const isCurrent = activeChannel?.id === ch.id;
                      const isFav = favorites.includes(ch.id);
                      return (
                        <div
                          key={ch.id}
                          onClick={() => setActiveChannel(ch)}
                          className={`w-full p-2.5 rounded-xl border text-right transition cursor-pointer flex items-center justify-between gap-3 group ${
                            isCurrent
                              ? 'bg-cyan-950/60 border-cyan-500 text-white shadow-md'
                              : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={ch.logo_url}
                              alt={ch.name}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-lg object-cover bg-slate-950 border border-slate-800 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{ch.name}</p>
                              <p className="text-[10px] text-slate-400 truncate font-mono">
                                {ch.resolution} • {ch.stream_type}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => toggleFavorite(ch.id, e)}
                              className="p-1 text-slate-600 hover:text-amber-400 transition cursor-pointer opacity-80 group-hover:opacity-100"
                            >
                              <Star className={`w-3.5 h-3.5 ${isFav ? 'text-amber-400 fill-amber-400 opacity-100' : ''}`} />
                            </button>

                            {isCurrent ? (
                              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 transition" />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: SUBSCRIPTION CREDENTIALS & M3U / XTREAM URLS */}
        {/* ========================================================= */}
        {activeTab === 'credentials' && playlistInfo && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/40 border border-cyan-500/30 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-cyan-400" />
                  <span>بيانات وروابط تشغيل البث على التطبيقات والشاشات</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  استخدم الروابط أدناه لتشغيل القنوات على برامج IPTV مثل Smarters Pro, TiviMate, IBO Player, VLC أو أجهزة التلفاز الذكية.
                </p>
              </div>
              <button
                onClick={handleDownloadM3U}
                className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-cyan-600/20 cursor-pointer shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>تحميل ملف M3U</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Xtream Codes API */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-indigo-400 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    بيانات سيرفر Xtream Codes API (الأكثر شيوعاً)
                  </span>
                  <span className="text-[10px] bg-indigo-950 text-indigo-300 px-2.5 py-0.5 rounded-full border border-indigo-800 font-mono">
                    Xtream API
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  مناسب لبرامج IPTV Smarters Pro, TiviMate, XCIPTV, IBO Player وغيرها:
                </p>

                <div className="space-y-2.5 bg-slate-950 p-4 rounded-xl border border-slate-800/80 font-mono text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-500">اسم السيرفر / Any Name:</span>
                    <span className="text-white font-bold">VIP IPTV Server</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-500">Host / Server URL:</span>
                    <span className="text-cyan-300 font-bold truncate max-w-[200px]" dir="ltr">{playlistInfo.xtream_host}</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-800">
                    <span className="text-slate-500">Username:</span>
                    <span className="text-white font-bold">{playlistInfo.xtream_user}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500">Password:</span>
                    <span className="text-emerald-400 font-bold">{playlistInfo.xtream_pass}</span>
                  </div>
                </div>

                <button
                  onClick={() => copyToClipboard(`Server URL: ${playlistInfo.xtream_host}\nUsername: ${playlistInfo.xtream_user}\nPassword: ${playlistInfo.xtream_pass}`, 'xtream_all')}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer border border-slate-700"
                >
                  {copiedKey === 'xtream_all' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-indigo-400" />}
                  <span>نسخ جميع بيانات Xtream Codes بنقرة واحدة</span>
                </button>
              </div>

              {/* Card 2: M3U Plus URL */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    رابط ملف وقائمة M3U Plus الشاملة
                  </span>
                  <span className="text-[10px] bg-cyan-950 text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-800 font-mono">
                    M3U8 Playlist
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  يحتوي على كافة القنوات والتصنيفات والأيقونات المحدثة تلقائياً:
                </p>

                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={playlistInfo.m3u_url}
                      className="w-full pr-3 pl-12 py-2.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 truncate"
                      dir="ltr"
                    />
                    <button
                      onClick={() => copyToClipboard(playlistInfo.m3u_url, 'm3u_url')}
                      className="absolute left-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer"
                    >
                      {copiedKey === 'm3u_url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* EPG XMLTV Link */}
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    رابط دليل البرامج الإلكتروني (EPG XMLTV):
                  </span>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={`${playlistInfo.xtream_host}/xmltv.php?username=${encodeURIComponent(playlistInfo.xtream_user)}&password=${encodeURIComponent(playlistInfo.xtream_pass)}`}
                      className="w-full pr-3 pl-12 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[10px] text-slate-400 truncate"
                      dir="ltr"
                    />
                    <button
                      onClick={() => copyToClipboard(`${playlistInfo.xtream_host}/xmltv.php?username=${encodeURIComponent(playlistInfo.xtream_user)}&password=${encodeURIComponent(playlistInfo.xtream_pass)}`, 'epg_url')}
                      className="absolute left-2 top-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                    >
                      {copiedKey === 'epg_url' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Setup Guide */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>طريقة التشغيل على الأجهزة والتطبيقات المختلفة</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-400">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                  <h4 className="font-bold text-white">📱 هواتف Android وشاشات Smart TV:</h4>
                  <p>قم بتحميل تطبيق <strong className="text-cyan-300">IPTV Smarters Pro</strong> أو <strong className="text-cyan-300">TiviMate</strong> واختر "Login with Xtream Codes API" وانسخ البيانات الموضحة أعلاه.</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                  <h4 className="font-bold text-white">🍏 أجهزة iPhone و iPad و Apple TV:</h4>
                  <p>قم بتحميل تطبيق <strong className="text-indigo-300">GSE Smart IPTV</strong> أو <strong className="text-indigo-300">Smarters Player Lite</strong> وأدخل رابط M3U أو بيانات Xtream.</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5">
                  <h4 className="font-bold text-white">💻 الكمبيوتر (Windows / Mac):</h4>
                  <p>استخدم برنامج <strong className="text-emerald-300">VLC Media Player</strong> (افتح الرابط عبر مسار الشبكة Media → Open Network Stream) أو شاهد القنوات مباشرة من هذا المتصفح.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ACCOUNT DETAILS & SECURITY */}
        {/* ========================================================= */}
        {activeTab === 'account' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Account Specification */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-cyan-400" />
                  <span>تفاصيل وحالة الاشتراك</span>
                </h3>

                <div className="space-y-3 text-xs divide-y divide-slate-800">
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-400">اسم المستخدم:</span>
                    <span className="font-bold text-white font-mono">{userData?.username}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-400">حالة الحساب:</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      نشط ومصرح
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-400">تاريخ بدء الاشتراك:</span>
                    <span className="font-mono text-slate-300">{userData?.start_date || 'غير محدد'}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-400">تاريخ الانتهاء:</span>
                    <span className="font-mono text-cyan-400 font-bold">{userData?.expire_date || 'غير محدد'}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-400">الأيام المتبقية:</span>
                    <span className="font-bold text-emerald-400">{remainingDays !== null ? `${remainingDays} يوماً` : 'نشط'}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-slate-400">الأجهزة المسموح بها في وقت واحد:</span>
                    <span className="font-bold text-white">{userData?.allowed_devices || 1} جهاز</span>
                  </div>
                </div>

                {/* Session Reset */}
                <div className="pt-4 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-white">إلغاء قفل الجلسات (Force Disconnect)</p>
                      <p className="text-[11px] text-slate-400">في حال توقف البث على أحد أجهزتك أو نسيت إيقافه في جهاز آخر</p>
                    </div>
                    <button
                      onClick={handleDisconnectAll}
                      disabled={isDisconnecting}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold transition cursor-pointer border border-amber-500/30 disabled:opacity-50"
                    >
                      {isDisconnecting ? 'جارِ التحرير...' : 'تحرير الاتصالات'}
                    </button>
                  </div>
                  {disconnectMsg && (
                    <div className="p-2.5 rounded-lg bg-slate-950 text-emerald-400 text-xs font-semibold text-center border border-emerald-500/20">
                      {disconnectMsg}
                    </div>
                  )}
                </div>
              </div>

              {/* Change Password Form */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-indigo-400" />
                  <span>تغيير كلمة المرور الخاصة باشتراكك</span>
                </h3>

                {passMessage && (
                  <div className={`p-3 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-2 ${
                    passMessage.type === 'success'
                      ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                      : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                  }`}>
                    {passMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    <span>{passMessage.text}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">كلمة المرور الحالية</label>
                    <input
                      type="password"
                      required
                      value={currentPass}
                      onChange={(e) => setCurrentPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-hidden focus:border-indigo-500"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">كلمة المرور الجديدة</label>
                    <input
                      type="password"
                      required
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-hidden focus:border-indigo-500"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">تأكيد كلمة المرور الجديدة</label>
                    <input
                      type="password"
                      required
                      value={confirmNewPass}
                      onChange={(e) => setConfirmNewPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-hidden focus:border-indigo-500"
                      dir="ltr"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isChangingPass}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/20 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isChangingPass ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Key className="w-4 h-4" />
                        <span>حفظ كلمة المرور الجديدة</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
