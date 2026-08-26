import React from 'react';
import { Radio, RefreshCw, Smartphone, Globe, Tv, Clock, Power, ShieldAlert } from 'lucide-react';
import { ActiveConnection } from '../types';

interface LiveConnectionsViewProps {
  connections?: ActiveConnection[];
  onRefresh: () => void;
  onKillConnection: (id: string) => Promise<void>;
}

export const LiveConnectionsView: React.FC<LiveConnectionsViewProps> = ({
  connections = [],
  onRefresh,
  onKillConnection
}) => {
  const safeConnections = Array.isArray(connections) ? connections : [];
  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-purple-400 animate-pulse" />
            مركز مراقبة الاتصالات المتزامنة اللحظية (NOC Live)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            مراقبة جلسات البث النشطة في الوقت الفعلي مع القدرة على قطع أي اتصال متجاوز
          </p>
        </div>

        <button
          onClick={onRefresh}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
          <span>تحديث الاتصالات</span>
        </button>
      </div>

      {/* Active Connections Count Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">إجمالي الجلسات النشطة الآن</span>
            <span className="text-2xl font-black text-purple-400 font-mono">{safeConnections.length} جلسة</span>
          </div>
          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">المستخدمين المتصلين</span>
            <span className="text-2xl font-black text-cyan-400 font-mono">
              {new Set(safeConnections.map(c => c.user_id)).size} مستخدم
            </span>
          </div>
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Smartphone className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">حالة نظام فرض القيود</span>
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              فعال ومحمي في الـ Backend
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Table */}
      {safeConnections.length === 0 ? (
        <div className="p-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-400">
          <Radio className="w-10 h-10 mx-auto mb-2 opacity-30 text-purple-400" />
          <p className="text-sm font-semibold text-slate-300">لا توجد أي جلسة بث نشطة حالياً</p>
          <p className="text-xs text-slate-500 mt-1">
            عند قيام أي مستخدم بفتح قناة عبر VLC أو تطبيق IPTV أو مشغل الويب، ستظهر جلسته هنا فوراً
          </p>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">المستخدم</th>
                  <th className="py-3.5 px-4">القناة المشغلة</th>
                  <th className="py-3.5 px-4">عنوان IP</th>
                  <th className="py-3.5 px-4">برنامج التشغيل (User-Agent)</th>
                  <th className="py-3.5 px-4">وقت بدء الجلسة</th>
                  <th className="py-3.5 px-4">آخر إشارة نبض</th>
                  <th className="py-3.5 px-4 text-center">قطع الاتصال</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {safeConnections.map((conn) => (
                  <tr key={conn.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-cyan-300">
                      {conn.username}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Tv className="w-3.5 h-3.5 text-purple-400" />
                        <span className="font-semibold text-white">{conn.channel_name}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-500" />
                        <span>{conn.ip}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px] max-w-[200px] truncate" title={conn.user_agent}>
                      {conn.user_agent}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      {new Date(conn.started_at).toLocaleTimeString('ar-EG')}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-emerald-400">
                      منذ ثوانٍ
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onKillConnection(conn.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/60 text-rose-400 border border-rose-800/60 hover:bg-rose-600 hover:text-white transition cursor-pointer text-xs font-semibold"
                        title="إنهاء الجلسة فوراً"
                      >
                        قطع الاتصال
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
