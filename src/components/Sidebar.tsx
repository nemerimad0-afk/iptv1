import React from 'react';
import { 
  LayoutDashboard, 
  Tv, 
  Layers, 
  FolderCheck, 
  Users, 
  Radio, 
  Activity, 
  Bell, 
  BarChart3, 
  Settings, 
  ExternalLink,
  ShieldCheck,
  Server,
  LogOut,
  Sparkles
} from 'lucide-react';
import { ViewMode } from '../types';

interface SidebarProps {
  currentView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  activeConnectionsCount: number;
  unreadNotificationsCount: number;
  offlineChannelsCount?: number;
  isOpen?: boolean;
  onClose?: () => void;
  onLogout?: () => void;
  adminUsername?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  activeConnectionsCount,
  unreadNotificationsCount,
  offlineChannelsCount = 0,
  isOpen = true,
  onClose = () => {},
  onLogout = () => {},
  adminUsername = 'Admin'
}) => {
  const menuItems = [
    {
      id: 'dashboard' as ViewMode,
      label: 'لوحة التحكم',
      enLabel: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'channels' as ViewMode,
      label: 'إدارة القنوات والبث',
      enLabel: 'Channels & Streams',
      icon: Tv,
      badge: offlineChannelsCount > 0 ? `${offlineChannelsCount} متوقف` : undefined,
      badgeColor: 'bg-red-500/10 text-red-400 border border-red-500/20'
    },
    {
      id: 'categories' as ViewMode,
      label: 'التصنيفات والمجموعات',
      enLabel: 'Categories',
      icon: Layers,
    },
    {
      id: 'playlists' as ViewMode,
      label: 'الباقات وقوائم التشغيل',
      enLabel: 'Playlists & Packages',
      icon: FolderCheck,
    },
    {
      id: 'users' as ViewMode,
      label: 'المستخدمين والاشتراكات',
      enLabel: 'Users & Subscriptions',
      icon: Users,
    },
    {
      id: 'connections' as ViewMode,
      label: 'الاتصالات الحية (NOC)',
      enLabel: 'Live Connections',
      icon: Radio,
      badge: activeConnectionsCount > 0 ? `${activeConnectionsCount} نشط` : undefined,
      badgeColor: 'bg-green-500/10 text-green-400 border border-green-500/20'
    },
    {
      id: 'monitoring' as ViewMode,
      label: 'مراقبة حالة السيرفرات',
      enLabel: 'Stream Monitoring',
      icon: Activity,
    },
    {
      id: 'notifications' as ViewMode,
      label: 'مركز التنبيهات',
      enLabel: 'Notifications',
      icon: Bell,
      badge: unreadNotificationsCount > 0 ? unreadNotificationsCount.toString() : undefined,
      badgeColor: 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
    },
    {
      id: 'reports' as ViewMode,
      label: 'التقارير والإحصائيات',
      enLabel: 'Reports & CSV',
      icon: BarChart3,
    },
    {
      id: 'settings' as ViewMode,
      label: 'إعدادات المنصة وXtream API',
      enLabel: 'Settings & API',
      icon: Settings,
    }
  ];

  const handleItemClick = (view: ViewMode) => {
    onSelectView(view);
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed top-0 bottom-0 right-0 z-50 w-64 bg-[#1E293B] border-l border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-bold text-white shadow-xs">
              IP
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">لوحة الإدارة</h1>
              <p className="text-[11px] text-slate-400">منظومة بث IPTV المتكاملة</p>
            </div>
          </div>
        </div>

        {/* Server Status Pill */}
        <div className="px-4 py-2.5 border-b border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700/60 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-slate-300 text-[11px] font-medium">سيرفر البث: مستقر</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400">Port 3000</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            القائمة الرئيسية
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-nav-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-400 font-medium'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                  <span className="text-right">{item.label}</span>
                </div>

                {item.badge && (
                  <span className={`text-[11px] px-2 py-0.5 rounded font-medium ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            بوابة المشتركين
          </div>

          {/* Subscriber Portal Switch */}
          <button
            id="switch-to-subscriber-portal-btn"
            onClick={() => handleItemClick('subscriber_portal')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              currentView === 'subscriber_portal'
                ? 'bg-indigo-600/10 text-indigo-400 font-medium border border-indigo-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>بوابة المشتركين (Live Portal)</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-indigo-400 opacity-80" />
          </button>
        </nav>

        {/* Footer User Info & Logout */}
        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/50 p-3 rounded-lg flex items-center justify-between border border-slate-700/40">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-white">
                👤
              </div>
              <div className="text-xs overflow-hidden">
                <p className="text-white font-medium truncate">{adminUsername}</p>
                <p className="text-slate-400 text-[11px]">متصل الآن</p>
              </div>
            </div>

            <button
              id="sidebar-logout-btn"
              onClick={onLogout}
              title="تسجيل الخروج"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/30 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
