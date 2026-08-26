import React, { useState, useMemo } from 'react';
import { 
  Tv, 
  Play, 
  Copy, 
  Check, 
  Download, 
  Key, 
  Calendar, 
  Smartphone, 
  Search, 
  Layers, 
  Globe, 
  Sparkles, 
  UserCheck,
  ShieldCheck,
  ExternalLink,
  Volume2
} from 'lucide-react';
import { SubscriberUser, Channel, Category } from '../types';

interface UserPortalViewProps {
  users?: SubscriberUser[];
  channels?: Channel[];
  categories?: Category[];
  serverHost?: string;
  onPreviewChannel: (channel: Channel) => void;
}

export const UserPortalView: React.FC<UserPortalViewProps> = ({
  users = [],
  channels = [],
  categories = [],
  serverHost = '',
  onPreviewChannel
}) => {
  const safeUsers = Array.isArray(users) ? users : [];
  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeCategories = Array.isArray(categories) ? categories : [];

  const [selectedUserId, setSelectedUserId] = useState<string>(safeUsers[0]?.id || '');
  const [selectedCatId, setSelectedCatId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const currentUser = useMemo(() => {
    return safeUsers.find(u => u && u.id === selectedUserId) || safeUsers[0];
  }, [safeUsers, selectedUserId]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const allowedChannels = useMemo(() => {
    if (!currentUser) return safeChannels;
    // If user has specific categories or playlists
    return safeChannels.filter(c => c && c.is_active);
  }, [safeChannels, currentUser]);

  const filteredChannels = useMemo(() => {
    return allowedChannels.filter(c => {
      if (!c) return false;
      const matchCat = selectedCatId === 'ALL' || c.category_id === selectedCatId;
      const matchSearch = (c.name || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [allowedChannels, selectedCatId, searchQuery]);

  const daysRemaining = useMemo(() => {
    if (!currentUser) return 0;
    const diff = new Date(currentUser.expire_date).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="p-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-400">
        <p>يرجى إنشاء حساب مستخدم أولاً في قسم "المستخدمين"</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner with User Switcher */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950/80 via-slate-900 to-purple-950/80 border border-cyan-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-500/30 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            بوابة المشتركين والمشغل السحابي (Subscriber Portal)
          </span>
          <h2 className="text-xl font-bold text-white">
            أهلاً بك، {currentUser.username}
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            شاهد قنواتك مباشرة في المتصفح أو احصل على بيانات الدخول لتطبيقات الشاشات الذكية وVLC
          </p>
        </div>

        {/* User Account Switcher */}
        <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-xl border border-slate-800">
          <span className="text-xs text-slate-400 font-semibold px-2">معاينة بحساب:</span>
          <select
            value={currentUser.id}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 text-xs text-white border border-slate-700 font-mono focus:outline-hidden"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username} ({u.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Subscription Card & Xtream Credentials */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Account Status Card */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold block mb-2">حالة الاشتراك الحالية</span>
            <div className="flex items-center gap-3 mb-3">
              <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-lg font-black text-white block font-mono">{currentUser.username}</span>
                <span className="text-xs text-emerald-400 font-bold">
                  {currentUser.status === 'active' ? 'اشتراك نشط' : 'حساب منتهي أو معطل'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>تاريخ الانتهاء:</span>
                <span className="text-white font-mono">{new Date(currentUser.expire_date).toLocaleDateString('ar-EG')}</span>
              </div>
              <div className="flex justify-between">
                <span>المدة المتبقية:</span>
                <span className="text-cyan-400 font-bold">{daysRemaining > 0 ? `${daysRemaining} يوم` : 'منتهي'}</span>
              </div>
              <div className="flex justify-between">
                <span>الأجهزة المتزامنة:</span>
                <span className="text-purple-400 font-mono font-bold">{currentUser.allowed_devices} جهاز</span>
              </div>
            </div>
          </div>

          <a
            href={`${serverHost}/get.php?username=${encodeURIComponent(currentUser.username)}&password=${encodeURIComponent(currentUser.password)}&type=m3u_plus&output=m3u8`}
            download={`${currentUser.username}_playlist.m3u`}
            className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            <span>تحميل ملف M3U للجهاز</span>
          </a>
        </div>

        {/* Xtream Codes Config Box */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-bold">بيانات تسجيل الدخول لمشغلات IPTV (Xtream Codes API)</span>
            <span className="text-[10px] text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded-full border border-cyan-800/60">
              IPTV Smarters / TiviMate
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            {/* Host */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div className="truncate">
                <span className="text-[10px] text-slate-500 block">Server URL</span>
                <span className="font-mono text-white font-bold truncate block">{serverHost}</span>
              </div>
              <button
                onClick={() => copyToClipboard(serverHost, 'host')}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                {copiedKey === 'host' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Username */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 block">Username</span>
                <span className="font-mono text-white font-bold">{currentUser.username}</span>
              </div>
              <button
                onClick={() => copyToClipboard(currentUser.username, 'user')}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                {copiedKey === 'user' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Password */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 block">Password</span>
                <span className="font-mono text-white font-bold">{currentUser.password}</span>
              </div>
              <button
                onClick={() => copyToClipboard(currentUser.password, 'pass')}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white shrink-0"
              >
                {copiedKey === 'pass' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* M3U Link Box */}
          {(() => {
            const userM3uUrl = `${serverHost}/get.php?username=${encodeURIComponent(currentUser.username)}&password=${encodeURIComponent(currentUser.password)}&type=m3u_plus&output=m3u8`;
            return (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="text-[10px] text-purple-400 font-bold block">رابط تشغيل M3U المباشر:</span>
                  <span className="text-[11px] font-mono text-slate-300 truncate block" dir="ltr">
                    {userM3uUrl}
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(userM3uUrl, 'm3u')}
                  className="p-2 rounded-lg bg-purple-900/60 text-purple-200 hover:bg-purple-600 hover:text-white transition shrink-0"
                  title="نسخ الرابط"
                >
                  {copiedKey === 'm3u' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Live Channel Player Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 p-4 rounded-2xl border border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Tv className="w-5 h-5 text-cyan-400" />
              دليل ومشغل القنوات المباشر ({filteredChannels.length} قناة متاحة)
            </h3>
            <p className="text-xs text-slate-400">انقر على أي قناة لتشغيل البث فوراً عبر مشغل الـ HLS المدمج</p>
          </div>

          {/* Search & Category Filter */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في القنوات..."
                className="pr-8 pl-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500"
              />
            </div>

            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300"
            >
              <option value="ALL">جميع التصنيفات</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name_ar}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Channel Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredChannels.map((ch) => (
            <div
              key={ch.id}
              onClick={() => onPreviewChannel(ch)}
              className="group p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 hover:bg-slate-850 transition duration-150 cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="relative rounded-xl overflow-hidden mb-3 aspect-video bg-slate-950 flex items-center justify-center border border-slate-800">
                  <img
                    src={ch.logo_url}
                    alt={ch.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-cover rounded-lg group-hover:scale-105 transition"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-cyan-500 text-black flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-xs text-[10px] font-mono text-cyan-300 font-bold">
                    {ch.resolution}
                  </span>
                </div>

                <h4 className="font-bold text-white text-xs line-clamp-1 mb-1">{ch.name}</h4>
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>{ch.country}</span>
                  <span className="text-emerald-400 font-bold">● {ch.status}</span>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-mono text-cyan-400 font-bold">{ch.stream_type}</span>
                <span className="text-[11px] text-slate-300 group-hover:text-cyan-300 font-semibold flex items-center gap-1">
                  <Play className="w-3 h-3" />
                  تشغيل
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
