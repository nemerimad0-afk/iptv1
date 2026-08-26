import React from 'react';
import { BarChart3, TrendingUp, AlertOctagon, CheckCircle2, Tv, Users, Download, Activity } from 'lucide-react';
import { Channel, SubscriberUser, StreamCheckLog } from '../types';

interface ReportsViewProps {
  channels?: Channel[];
  users?: SubscriberUser[];
  logs?: StreamCheckLog[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ channels = [], users = [], logs = [] }) => {
  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeUsers = Array.isArray(users) ? users : [];
  const safeLogs = Array.isArray(logs) ? logs : [];

  const onlineChannels = safeChannels.filter(c => c && c.status === 'ONLINE' && c.is_active);
  const activeUsers = safeUsers.filter(u => u && u.status === 'active');
  const expiredUsers = safeUsers.filter(u => u && u.status === 'expired');

  const totalChecks = safeLogs.length || 1;
  const successfulChecks = safeLogs.filter(l => l && l.status === 'ONLINE').length;
  const overallReliability = Math.round((successfulChecks / totalChecks) * 100);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            التقارير والإحصائيات المتقدمة (Reports & Analytics)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            مؤشرات أداء السيرفر، نسب توفر القنوات، ومعدلات نشاط واستهلاك المشتركين
          </p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-semibold">معدل موثوقية البث العام (SLA)</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-400 font-mono">{overallReliability}%</span>
            <span className="text-xs text-slate-500 font-medium">Uptime Guarantee</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${overallReliability}%` }}></div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-semibold">حالة الاشتراكات الفعالة</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white font-mono">{activeUsers.length}</span>
            <span className="text-xs text-slate-400">من إجمالي {users.length} حساب</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-3 flex justify-between">
            <span>منتهية: <strong className="text-rose-400">{expiredUsers.length}</strong></span>
            <span>نسبة التجديد: <strong className="text-cyan-400">{Math.round((activeUsers.length / (users.length || 1)) * 100)}%</strong></span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-400 font-semibold">القنوات المصرحة الجاهزة</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Tv className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-purple-400 font-mono">{onlineChannels.length}</span>
            <span className="text-xs text-slate-400">من إجمالي {channels.length} قناة</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-purple-500 h-full rounded-full"
              style={{ width: `${Math.round((onlineChannels.length / (channels.length || 1)) * 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Channel Reliability Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          <span>ترتيب القنوات حسب الجاهزية والسرعة (Channel Performance Ranking)</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold">
              <tr>
                <th className="py-3 px-4">القناة</th>
                <th className="py-3 px-4">البروتوكول</th>
                <th className="py-3 px-4">الدقة</th>
                <th className="py-3 px-4">نسبة الاستقرار (Uptime)</th>
                <th className="py-3 px-4">زمن الاستجابة (Latency)</th>
                <th className="py-3 px-4">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {channels.map((ch) => (
                <tr key={ch.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-sans text-white font-bold flex items-center gap-2">
                    <img src={ch.logo_url} alt="" referrerPolicy="no-referrer" className="w-6 h-6 rounded-sm object-cover" />
                    <span>{ch.name}</span>
                  </td>
                  <td className="py-3 px-4 text-cyan-300">{ch.stream_type}</td>
                  <td className="py-3 px-4 text-slate-300 font-sans">{ch.resolution}</td>
                  <td className="py-3 px-4 text-emerald-400 font-bold">{ch.uptime_percentage}%</td>
                  <td className="py-3 px-4 text-slate-300">{ch.response_time_ms || '-'}ms</td>
                  <td className="py-3 px-4 font-sans">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ch.status === 'ONLINE' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}>
                      {ch.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
