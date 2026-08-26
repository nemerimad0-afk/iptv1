import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  RotateCcw, 
  Power, 
  Copy, 
  Check, 
  Download, 
  Key, 
  Smartphone, 
  Calendar, 
  Eye, 
  ExternalLink,
  ShieldAlert,
  FileSpreadsheet
} from 'lucide-react';
import { SubscriberUser, UserStatus, PlaylistPackage } from '../types';

interface UsersViewProps {
  users?: SubscriberUser[];
  playlists?: PlaylistPackage[];
  onOpenAddModal: () => void;
  onEditUser: (user: SubscriberUser) => void;
  onDeleteUser: (id: string) => Promise<void>;
  onRenewUser: (id: string, days: number) => Promise<void>;
  onToggleUserStatus: (id: string) => Promise<void>;
  serverHost: string;
}

export const UsersView: React.FC<UsersViewProps> = ({
  users = [],
  playlists = [],
  onOpenAddModal,
  onEditUser,
  onDeleteUser,
  onRenewUser,
  onToggleUserStatus,
  serverHost
}) => {
  const safeUsers = Array.isArray(users) ? users : [];
  const safePlaylists = Array.isArray(playlists) ? playlists : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<SubscriberUser | null>(null);
  const [renewingUser, setRenewingUser] = useState<SubscriberUser | null>(null);
  const [renewDays, setRenewDays] = useState(30);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const playlistMap = useMemo(() => {
    const map = new Map<string, string>();
    safePlaylists.forEach(p => {
      if (p && p.id) map.set(p.id, p.name);
    });
    return map;
  }, [safePlaylists]);

  const filteredUsers = useMemo(() => {
    return safeUsers.filter(u => {
      if (!u) return false;
      const matchSearch = 
        (u.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.notes && u.notes.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchStatus = statusFilter === 'ALL' || u.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [safeUsers, searchQuery, statusFilter]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewingUser) return;
    await onRenewUser(renewingUser.id, renewDays);
    setRenewingUser(null);
  };

  const exportUsersCSV = () => {
    const headers = ['Username', 'Status', 'Start Date', 'Expire Date', 'Allowed Devices', 'Notes'];
    const rows = users.map(u => [
      u.username,
      u.status,
      new Date(u.start_date).toLocaleDateString(),
      new Date(u.expire_date).toLocaleDateString(),
      u.allowed_devices,
      `"${(u.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `iptv_subscribers_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getDaysRemaining = (expireDate: string) => {
    const diff = new Date(expireDate).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-xl border border-slate-700">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            إدارة حسابات واشتراكات المستخدمين ({users.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            توليد بيانات M3U وXtream Codes، وتحديد فترات الصلاحية والحد الأقصى للاتصالات
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={exportUsersCSV}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>تصدير CSV</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إنشاء حساب مستخدم</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث عن مستخدم بالاسم أو الملاحظات..."
            className="w-full pl-4 pr-10 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 focus:outline-hidden focus:border-indigo-500"
          >
            <option value="ALL">جميع الحسابات ({users.length})</option>
            <option value="active">النشطة فقط</option>
            <option value="expired">المنتهية فقط</option>
            <option value="disabled">المعطلة يدوياً</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-800/40 rounded-xl border border-slate-700 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-900/80 border-b border-slate-700 text-slate-400 font-medium uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4 font-medium">اسم المستخدم</th>
                <th className="py-3.5 px-4 font-medium">حالة الحساب</th>
                <th className="py-3.5 px-4 font-medium">تاريخ الإنشاء</th>
                <th className="py-3.5 px-4 font-medium">انتهاء الصلاحية</th>
                <th className="py-3.5 px-4 font-medium">الأجهزة المسموحة</th>
                <th className="py-3.5 px-4 font-medium">الاتصالات الحية</th>
                <th className="py-3.5 px-4 font-medium text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60">
              {filteredUsers.map((user) => {
                const daysRemaining = getDaysRemaining(user.expire_date);
                const isExpiringSoon = daysRemaining > 0 && daysRemaining <= 3;
                const isExpired = daysRemaining <= 0 || user.status === 'expired';

                return (
                  <tr
                    key={user.id}
                    className="hover:bg-slate-800/40 transition"
                  >
                    {/* Username */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-cyan-950 text-cyan-400 border border-cyan-800/60 flex items-center justify-center font-bold text-xs">
                          {user.username.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-bold text-white font-mono block">{user.username}</span>
                          <span className="text-[10px] text-slate-500 font-mono">ID: {user.id}</span>
                        </div>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4">
                      {user.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          نشط (Active)
                        </span>
                      ) : user.status === 'expired' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          منتهي الصلاحية
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                          معطل (Disabled)
                        </span>
                      )}
                    </td>

                    {/* Start Date */}
                    <td className="py-3.5 px-4 text-slate-300 font-mono">
                      {new Date(user.start_date).toLocaleDateString('ar-EG')}
                    </td>

                    {/* Expiration Date & Countdown */}
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-mono text-slate-200 block">
                          {new Date(user.expire_date).toLocaleDateString('ar-EG')}
                        </span>
                        {isExpired ? (
                          <span className="text-[10px] text-rose-400 font-bold">منتهي منذ {Math.abs(daysRemaining)} يوم</span>
                        ) : isExpiringSoon ? (
                          <span className="text-[10px] text-amber-400 font-bold">ينتهي خلال {daysRemaining} يوم!</span>
                        ) : (
                          <span className="text-[10px] text-emerald-400 font-medium">متبقي {daysRemaining} يوم</span>
                        )}
                      </div>
                    </td>

                    {/* Allowed Devices */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300 font-mono font-bold">
                        <Smartphone className="w-3 h-3" />
                        {user.allowed_devices || 1} أجهزة
                      </span>
                    </td>

                    {/* Active Connections */}
                    <td className="py-3.5 px-4">
                      <span className={`font-mono font-bold text-xs ${
                        (user.active_connections_count || 0) > 0 ? 'text-purple-400' : 'text-slate-500'
                      }`}>
                        {user.active_connections_count || 0} متصل الآن
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* View Access & M3U Details */}
                        <button
                          onClick={() => setSelectedUserForDetails(user)}
                          title="بيانات الاتصال ورابط M3U"
                          className="p-2 rounded-lg bg-cyan-950/60 text-cyan-400 border border-cyan-800/60 hover:bg-cyan-600 hover:text-white transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Renew Subscription */}
                        <button
                          onClick={() => setRenewingUser(user)}
                          title="تجديد الاشتراك"
                          className="p-2 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>

                        {/* Toggle Active / Disabled */}
                        <button
                          onClick={() => onToggleUserStatus(user.id)}
                          title={user.status === 'active' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                          className={`p-2 rounded-lg transition cursor-pointer ${
                            user.status === 'active'
                              ? 'bg-slate-800 text-slate-400 hover:text-amber-400'
                              : 'bg-amber-950/60 text-amber-400 border border-amber-800/60 hover:bg-amber-600 hover:text-white'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit */}
                        <button
                          onClick={() => onEditUser(user)}
                          title="تعديل الحساب"
                          className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete */}
                        <button
                          onClick={() => onDeleteUser(user.id)}
                          title="حذف الحساب"
                          className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Connection & Credentials Drawer Modal */}
      {selectedUserForDetails && (
        <div id="user-details-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div id="user-details-modal-content" className="relative w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    بيانات اتصال المستخدم: {selectedUserForDetails.username}
                  </h3>
                  <p className="text-xs text-slate-400">بيانات الدخول لمشغلات IPTV وروابط الـ M3U المخصصة</p>
                </div>
              </div>

              <button
                onClick={() => setSelectedUserForDetails(null)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                X
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto max-h-[80vh] custom-scrollbar">
              {/* Xtream Codes Credentials Box */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" />
                    <span>بيانات Xtream Codes (Host / User / Pass / Port)</span>
                  </h4>
                  <span className="text-[10px] bg-cyan-950 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-800">
                    لبرامج Smarters Pro / TiviMate
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Host */}
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">Server / Host URL</span>
                      <span className="font-mono text-white font-bold truncate block">{serverHost}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(serverHost, 'host')}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white transition shrink-0"
                      title="نسخ Host"
                    >
                      {copiedKey === 'host' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Port */}
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Port (المنفذ)</span>
                      <span className="font-mono text-white font-bold">
                        {window.location.port || (window.location.protocol === 'https:' ? '443' : '80')}
                      </span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(window.location.port || (window.location.protocol === 'https:' ? '443' : '80'), 'port')}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white transition shrink-0"
                      title="نسخ المنفذ"
                    >
                      {copiedKey === 'port' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Username */}
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Username</span>
                      <span className="font-mono text-white font-bold">{selectedUserForDetails.username}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(selectedUserForDetails.username, 'user')}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white transition"
                      title="نسخ اسم المستخدم"
                    >
                      {copiedKey === 'user' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Password */}
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Password</span>
                      <span className="font-mono text-white font-bold">{selectedUserForDetails.password}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(selectedUserForDetails.password, 'pass')}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white transition"
                      title="نسخ كلمة المرور"
                    >
                      {copiedKey === 'pass' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* M3U Playlist Links Box */}
              {(() => {
                const m3uPlusUrl = `${serverHost}/get.php?username=${encodeURIComponent(selectedUserForDetails.username)}&password=${encodeURIComponent(selectedUserForDetails.password)}&type=m3u_plus&output=m3u8`;
                const directM3uUrl = `${serverHost}/playlist/${encodeURIComponent(selectedUserForDetails.username)}/${encodeURIComponent(selectedUserForDetails.password)}.m3u`;
                const epgUrl = `${serverHost}/xmltv.php?username=${encodeURIComponent(selectedUserForDetails.username)}&password=${encodeURIComponent(selectedUserForDetails.password)}`;

                return (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-purple-400 flex items-center gap-1.5">
                        <Download className="w-3.5 h-3.5" />
                        <span>روابط M3U و EPG الشاملة للمشترك</span>
                      </h4>
                      <a
                        href={m3uPlusUrl}
                        download={`${selectedUserForDetails.username}_iptv.m3u`}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        تحميل ملف M3U
                      </a>
                    </div>

                    {/* M3U Plus URL */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 block font-semibold">رابط M3U Plus (HLS / m3u8):</span>
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-300 truncate" dir="ltr">
                          {m3uPlusUrl}
                        </span>
                        <button
                          onClick={() => copyToClipboard(m3uPlusUrl, 'm3u_plus')}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white transition shrink-0"
                          title="نسخ الرابط"
                        >
                          {copiedKey === 'm3u_plus' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* Direct M3U URL */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 block font-semibold">رابط Playlist المباشر (Direct):</span>
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-300 truncate" dir="ltr">
                          {directM3uUrl}
                        </span>
                        <button
                          onClick={() => copyToClipboard(directM3uUrl, 'direct_m3u')}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white transition shrink-0"
                          title="نسخ الرابط المباشر"
                        >
                          {copiedKey === 'direct_m3u' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* EPG URL */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 block font-semibold">رابط دليل البرامج (XMLTV EPG URL):</span>
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-300 truncate" dir="ltr">
                          {epgUrl}
                        </span>
                        <button
                          onClick={() => copyToClipboard(epgUrl, 'epg_url')}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white transition shrink-0"
                          title="نسخ رابط EPG"
                        >
                          {copiedKey === 'epg_url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">تاريخ الانتهاء</span>
                  <span className="font-bold text-white font-mono">{new Date(selectedUserForDetails.expire_date).toLocaleDateString()}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">الأجهزة المسموحة</span>
                  <span className="font-bold text-cyan-400">{selectedUserForDetails.allowed_devices} أجهزة</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">الحالة</span>
                  <span className="font-bold text-emerald-400">{selectedUserForDetails.status}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedUserForDetails(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Renew Subscription Modal */}
      {renewingUser && (
        <div id="renew-subscription-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-emerald-400" />
                تجديد اشتراك: {renewingUser.username}
              </h3>
              <button onClick={() => setRenewingUser(null)} className="text-slate-400 hover:text-white">
                X
              </button>
            </div>

            <p className="text-xs text-slate-400">
              تاريخ الانتهاء الحالي: <strong className="text-white">{new Date(renewingUser.expire_date).toLocaleDateString()}</strong>
            </p>

            <form onSubmit={handleRenewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">اختر مدة التجديد الإضافية</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '+30 يوم (شهر)', days: 30 },
                    { label: '+90 يوم (3 شهور)', days: 90 },
                    { label: '+365 يوم (سنة)', days: 365 }
                  ].map(p => (
                    <button
                      key={p.days}
                      type="button"
                      onClick={() => setRenewDays(p.days)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        renewDays === p.days
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setRenewingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md"
                >
                  تأكيد التجديد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
