import React, { useState } from 'react';
import { Menu, Bell, RefreshCw, Plus, Radio, Server, CheckCheck, Trash2, Globe } from 'lucide-react';
import { ViewMode, NotificationItem } from '../types';

interface HeaderProps {
  currentView: ViewMode;
  onOpenMobileMenu?: () => void;
  onOpenAddChannel?: () => void;
  onOpenAddUser?: () => void;
  onCheckAllStreams?: () => void;
  isCheckingStreams?: boolean;
  notifications?: NotificationItem[];
  unreadCount?: number;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onClearNotifications?: () => void;
  serverHost?: string;
  onSelectView?: (view: ViewMode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onOpenMobileMenu = () => {},
  onOpenAddChannel = () => {},
  onOpenAddUser = () => {},
  onCheckAllStreams = () => {},
  isCheckingStreams = false,
  notifications = [],
  unreadCount: explicitUnreadCount,
  onMarkNotificationRead = (_id: string) => {},
  onMarkAllNotificationsRead = () => {},
  onClearNotifications = () => {},
  serverHost = window.location.origin
}) => {
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  const safeNotifications = Array.isArray(notifications) ? notifications : [];

  const viewTitles: Record<ViewMode, { title: string; subtitle: string }> = {
    dashboard: { title: 'لوحة التحكم', subtitle: 'نظرة عامة ومراقبة حية للمنظومة' },
    channels: { title: 'إدارة القنوات', subtitle: 'إضافة وتعديل روابط البث القانونية المصرحة' },
    categories: { title: 'التصنيفات والمجموعات', subtitle: 'تنظيم القنوات في باقات وتصنيفات مخصصة' },
    playlists: { title: 'باقات البث M3U', subtitle: 'تجميع وتخصيص باقات القنوات للمشتركين' },
    users: { title: 'إدارة المستخدمين والاشتراكات', subtitle: 'توليد الحسابات وكلمات المرور وتحديد الصلاحيات' },
    connections: { title: 'الاتصالات الحية (NOC)', subtitle: 'متابعة الاتصالات المتزامنة والأجهزة اللحظية' },
    monitoring: { title: 'مراقبة حالة السيرفرات', subtitle: 'فحص دوري لزمن الاستجابة ونسبة الجاهزية' },
    notifications: { title: 'مركز التنبيهات', subtitle: 'سجل كامل لأحداث السيرفر وتوقف القنوات' },
    reports: { title: 'التقارير والإحصائيات', subtitle: 'تحليل دقيق لأداء المنصة وتصدير CSV' },
    settings: { title: 'إعدادات السيرفر وXtream API', subtitle: 'تكوين نطاق الخادم ومفاتيح الأمان' },
    subscriber_portal: { title: 'بوابة المشتركين', subtitle: 'معاينة تجربة المشاهدة وتشغيل القنوات المصرحة' }
  };

  const currentInfo = viewTitles[currentView] || { title: 'لوحة التحكم', subtitle: '' };
  const unreadCount = typeof explicitUnreadCount === 'number' 
    ? explicitUnreadCount 
    : safeNotifications.filter(n => !(n.read || n.is_read)).length;

  return (
    <header className="h-16 border-b border-slate-800 bg-[#1E293B]/50 backdrop-blur-md flex items-center justify-between px-4 lg:px-8 z-30 sticky top-0">
      {/* Right Side: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-4">
        <button
          id="mobile-menu-toggle-btn"
          onClick={onOpenMobileMenu}
          className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 lg:hidden hover:text-white"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base lg:text-lg font-bold text-white tracking-tight flex items-center gap-2">
            {currentInfo.title}
          </h1>
          <p className="text-xs text-slate-400 hidden sm:block">
            {currentInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Left Side: Status, Actions & Notification Bell */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Status Indicator */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <span className="text-xs text-slate-400 font-medium tracking-wider">الحالة: مستقر</span>
        </div>

        {/* Host Indicator */}
        <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300">
          <Globe className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-slate-400">Host:</span>
          <span className="text-indigo-300 truncate max-w-[160px]">{serverHost || 'http://localhost:3000'}</span>
        </div>

        {/* Stream Health Check Button */}
        <button
          id="check-all-streams-header-btn"
          onClick={onCheckAllStreams}
          disabled={isCheckingStreams}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
            isCheckingStreams
              ? 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
              : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
          }`}
          title="فحص فوري لجميع مصادر البث"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isCheckingStreams ? 'animate-spin' : ''}`} />
          <span className="hidden md:inline">{isCheckingStreams ? 'جارِ الفحص...' : 'فحص القنوات'}</span>
        </button>

        {/* Add Channel Shortcut */}
        <button
          id="add-channel-header-btn"
          onClick={onOpenAddChannel}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">إضافة قناة</span>
        </button>

        {/* Add User Shortcut */}
        <button
          id="add-user-header-btn"
          onClick={onOpenAddUser}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 shadow-xs transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">إنشاء مستخدم</span>
        </button>

        {/* Logout Button */}
        <button
          onClick={() => {
            localStorage.removeItem('iptv_auth_token');
            window.location.reload();
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 shadow-xs transition cursor-pointer"
          title="تسجيل الخروج"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
          <span className="hidden sm:inline">خروج</span>
        </button>

        {/* Notifications Dropdown Container */}
        <div className="relative">
          <button
            id="notifications-bell-btn"
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 transition cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -left-1 bg-red-500 text-[10px] text-white px-1.5 py-0.2 rounded-full font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifMenu && (
            <div
              id="notifications-dropdown-menu"
              className="absolute left-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="px-4 py-3 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-white">التنبيهات والإشعارات</span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-indigo-600/20 text-indigo-400 text-[10px] font-bold">
                      {unreadCount} جديد
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onMarkAllNotificationsRead()}
                    className="text-[11px] text-slate-400 hover:text-indigo-400 flex items-center gap-1 transition cursor-pointer"
                    title="تحديد الكل كمقروء"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>قراءة الكل</span>
                  </button>
                  <button
                    onClick={() => onClearNotifications()}
                    className="text-[11px] text-slate-400 hover:text-red-400 transition cursor-pointer"
                    title="مسح الإشعارات"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800 custom-scrollbar">
                {safeNotifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    لا توجد إشعارات حالياً
                  </div>
                ) : (
                  safeNotifications.slice(0, 8).map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => onMarkNotificationRead(notif.id)}
                      className={`p-3.5 transition cursor-pointer ${
                        (notif.read || notif.is_read) ? 'bg-slate-900/40 hover:bg-slate-800/50' : 'bg-slate-800/80 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h4 className={`text-xs font-semibold ${(notif.read || notif.is_read) ? 'text-slate-300' : 'text-indigo-300'}`}>
                          {notif.title}
                        </h4>
                        <span className="text-[10px] text-slate-500 font-mono shrink-0">
                          {new Date(notif.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{notif.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
