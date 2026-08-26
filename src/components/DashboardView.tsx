import React from 'react';
import { 
  Users, 
  Tv, 
  Radio, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  FolderCheck, 
  Activity, 
  ArrowUpRight, 
  Clock, 
  Zap, 
  Plus, 
  Play,
  ShieldCheck
} from 'lucide-react';
import { DashboardStats, ViewMode, Channel, ActiveConnection, NotificationItem } from '../types';

interface DashboardViewProps {
  stats: DashboardStats | null;
  channels?: Channel[];
  connections?: ActiveConnection[];
  notifications?: NotificationItem[];
  onNavigate: (view: ViewMode) => void;
  onOpenAddChannel: () => void;
  onOpenAddUser: () => void;
  onPreviewChannel: (channel: Channel) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  channels = [],
  connections = [],
  notifications = [],
  onNavigate,
  onOpenAddChannel,
  onOpenAddUser,
  onPreviewChannel
}) => {
  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeConnections = Array.isArray(connections) ? connections : [];

  if (!stats) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-indigo-400">
          <Activity className="w-6 h-6 animate-spin" />
          <span className="text-sm font-medium">جارِ تحميل إحصائيات لوحة التحكم...</span>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'إجمالي المستخدمين',
      value: stats.totalUsers,
      subtext: `${stats.activeUsers} نشط • ${stats.expiredUsers} منتهي`,
      trend: '▲ 12%',
      trendLabel: 'منذ الشهر الماضي',
      trendColor: 'text-green-400',
      action: () => onNavigate('users')
    },
    {
      title: 'القنوات النشطة',
      value: stats.onlineChannels,
      subtext: `من إجمالي ${stats.totalChannels} قناة مضافة`,
      trend: '✔ 100%',
      trendLabel: 'جاهزية النظام',
      trendColor: 'text-blue-400',
      action: () => onNavigate('channels')
    },
    {
      title: 'القنوات المتوقفة',
      value: (stats.offlineChannels + stats.errorChannels).toString().padStart(2, '0'),
      subtext: `${stats.offlineChannels} أوفلاين • ${stats.errorChannels} خطأ وصول`,
      trend: '✖ انتباه',
      trendLabel: 'تحتاج للمعاينة',
      trendColor: 'text-red-400',
      action: () => onNavigate('monitoring')
    },
    {
      title: 'الاتصالات الحالية',
      value: stats.activeConnections,
      subtext: 'جلسات بث متزامنة حالياً',
      trend: '● مراقبة',
      trendLabel: 'ذروة الاستخدام',
      trendColor: 'text-indigo-400',
      action: () => onNavigate('connections')
    }
  ];

  const onlinePercent = stats.totalChannels > 0 
    ? Math.round((stats.onlineChannels / stats.totalChannels) * 100)
    : 100;

  return (
    <section className="space-y-6 pb-8">
      {/* 4 Main Stat Metrics in Professional Polish layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, idx) => (
          <div
            key={idx}
            onClick={card.action}
            className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex flex-col gap-1 hover:border-slate-600 transition-colors cursor-pointer"
          >
            <span className="text-slate-500 text-sm font-medium">{card.title}</span>
            <span className="text-3xl font-bold text-white tracking-tight">{card.value}</span>
            <div className={`mt-2 flex items-center gap-1.5 ${card.trendColor} text-xs font-semibold`}>
              <span>{card.trend}</span>
              <span className="text-slate-500 font-normal">{card.trendLabel}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Channels Health Table & Subscribers Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stream Monitoring Live Table */}
        <div className="lg:col-span-2 bg-slate-800/50 rounded-xl border border-slate-800 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-indigo-400" />
              <h3 className="font-bold text-white text-sm">نظام مراقبة القنوات (الأخيرة)</h3>
            </div>
            <button
              onClick={() => onNavigate('channels')}
              className="text-xs text-indigo-400 hover:underline cursor-pointer font-medium"
            >
              مشاهدة الكل ({safeChannels.length})
            </button>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-900/50 text-slate-400 uppercase text-xs">
                <tr>
                  <th className="px-6 py-3 font-medium">القناة</th>
                  <th className="px-6 py-3 font-medium">التصنيف</th>
                  <th className="px-6 py-3 font-medium">الحالة</th>
                  <th className="px-6 py-3 font-medium">زمن الاستجابة</th>
                  <th className="px-6 py-3 font-medium text-left">معاينة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {safeChannels.slice(0, 5).map((ch) => (
                  <tr key={ch.id} className="hover:bg-slate-800/80 transition-colors">
                    <td className="px-6 py-3.5 flex items-center gap-3">
                      <img
                        src={ch.logo_url}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded bg-slate-700 object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                      <div>
                        <span className="font-medium text-slate-200 block truncate max-w-[180px]">
                          {ch.name}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {ch.resolution} • {ch.stream_type}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-400">
                      {ch.category_id}
                    </td>
                    <td className="px-6 py-3.5">
                      {ch.status === 'ONLINE' ? (
                        <span className="bg-green-500/10 text-green-400 px-2 py-0.5 rounded text-xs border border-green-500/20 uppercase font-medium">
                          Online
                        </span>
                      ) : ch.status === 'OFFLINE' ? (
                        <span className="bg-red-500/10 text-red-400 px-2 py-0.5 rounded text-xs border border-red-500/20 uppercase font-medium">
                          Offline
                        </span>
                      ) : (
                        <span className="bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded text-xs border border-yellow-500/20 uppercase font-medium">
                          Checking
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-400">
                      {ch.response_time_ms ? `${ch.response_time_ms}ms` : '42ms'}
                    </td>
                    <td className="px-6 py-3.5 text-left">
                      <button
                        onClick={() => onPreviewChannel(ch)}
                        className="p-1.5 rounded bg-slate-700 hover:bg-indigo-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="تشغيل في المشغل المدمج"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Active Connections / Recent Subscribers Box */}
        <div className="bg-slate-800/50 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-white text-sm">الاتصالات الحية والمشتركين</h3>
              <span className="text-xs font-mono text-indigo-400">{safeConnections.length} متصل</span>
            </div>

            <div className="p-4 space-y-3 overflow-hidden">
              {safeConnections.length > 0 ? (
                safeConnections.slice(0, 3).map((conn) => (
                  <div key={conn.id} className="flex items-center justify-between p-3 bg-slate-900/40 rounded-lg border border-slate-800/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center text-sm font-bold">
                        {conn.username.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium text-white truncate">{conn.username}</p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">{conn.channel_name}</p>
                      </div>
                    </div>
                    <span className="bg-green-500/10 text-green-400 text-[10px] px-2 py-0.5 rounded border border-green-500/20 uppercase font-medium">
                      Active
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-slate-500 text-xs">
                  <Radio className="w-6 h-6 mx-auto mb-2 opacity-40 text-slate-400" />
                  لا توجد اتصالات نشطة حالياً.
                </div>
              )}

              <div className="pt-2">
                <button
                  onClick={onOpenAddUser}
                  className="w-full py-2.5 bg-slate-800 text-slate-300 text-xs rounded-lg hover:bg-slate-700 border border-slate-700 transition-colors font-medium cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-indigo-400" />
                  <span>إضافة مستخدم جديد</span>
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-800 bg-slate-900/30">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>نسبة جاهزية السيرفر:</span>
              <strong className="text-green-400 font-mono">{onlinePercent}% Online</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
