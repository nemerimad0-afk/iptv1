import React from 'react';
import { Activity, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Clock, Server, Play } from 'lucide-react';
import { Channel, StreamCheckLog } from '../types';

interface MonitoringViewProps {
  channels?: Channel[];
  logs?: StreamCheckLog[];
  onCheckAll: () => void;
  onCheckSingle: (id: string) => void;
  onPreview: (channel: Channel) => void;
  isChecking: boolean;
}

export const MonitoringView: React.FC<MonitoringViewProps> = ({
  channels = [],
  logs = [],
  onCheckAll,
  onCheckSingle,
  onPreview,
  isChecking
}) => {
  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeLogs = Array.isArray(logs) ? logs : [];

  const onlineChannels = safeChannels.filter(c => c && c.status === 'ONLINE' && c.is_active);
  const offlineChannels = safeChannels.filter(c => c && c.status === 'OFFLINE' && c.is_active);
  const errorChannels = safeChannels.filter(c => c && c.status === 'ERROR' && c.is_active);

  const avgResponseTime = Math.round(
    onlineChannels.reduce((acc, c) => acc + (c.response_time_ms || 0), 0) / (onlineChannels.length || 1)
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            نظام المراقبة والفحص الآلي لمصادر البث (Stream Health Monitor)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            فحص دوري في الخلفية (Background Cron) لرصد انقطاع روابط HLS وجودة الاستجابة
          </p>
        </div>

        <button
          onClick={onCheckAll}
          disabled={isChecking}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
          <span>{isChecking ? 'جارِ فحص جميع المصادر...' : 'فحص شامل فوري الآن'}</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">القنوات العاملة (Online)</span>
            <span className="text-2xl font-black text-emerald-400 font-mono">{onlineChannels.length}</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">القنوات المتوقفة (Offline)</span>
            <span className="text-2xl font-black text-rose-400 font-mono">{offlineChannels.length}</span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
            <XCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">أخطاء الوصول والشهادات</span>
            <span className="text-2xl font-black text-amber-400 font-mono">{errorChannels.length}</span>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 block mb-1">متوسط زمن الاستجابة</span>
            <span className="text-2xl font-black text-cyan-400 font-mono">{avgResponseTime}ms</span>
          </div>
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Realtime Channel Health List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-cyan-400" />
          <span>حالة القنوات ومصادر البث المباشرة</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {channels.map((ch) => (
            <div
              key={ch.id}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <img
                  src={ch.logo_url}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover bg-slate-900 border border-slate-800 shrink-0"
                />
                <div>
                  <span className="font-bold text-xs text-white block">{ch.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono truncate max-w-[180px] block" dir="ltr">
                    {ch.stream_url}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-left">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      ch.status === 'ONLINE'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : ch.status === 'OFFLINE'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {ch.status}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 block mt-0.5 text-right">
                    {ch.response_time_ms ? `${ch.response_time_ms}ms` : '-'}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onPreview(ch)}
                    className="p-1.5 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-600 hover:text-white transition"
                    title="تشغيل تجريبي"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onCheckSingle(ch.id)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-cyan-400 transition"
                    title="فحص فوري"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stream Check Logs */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Clock className="w-4 h-4 text-purple-400" />
          <span>سجل عمليات الفحص والتقارير الأخيرة (Health Check Logs)</span>
        </h3>

        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">لا توجد سجلات فحص سابقة، اضغط على فحص شامل للبدء</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
            {logs.slice(0, 25).map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/60 flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      log.status === 'ONLINE' ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                  />
                  <span className="text-white font-bold">{log.channel_name}</span>
                  <span className="text-slate-500">[{log.status}]</span>
                </div>

                <div className="flex items-center gap-3 text-slate-400 text-[11px]">
                  <span>HTTP {log.http_status_code || 0}</span>
                  <span className="text-cyan-300">{log.response_time_ms}ms</span>
                  <span>{new Date(log.checked_at).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
