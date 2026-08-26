import React from 'react';
import { Bell, Check, CheckCheck, Trash2, AlertCircle, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { Notification } from '../types';

interface NotificationsViewProps {
  notifications?: Notification[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications = [],
  onMarkRead,
  onMarkAllRead
}) => {
  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const unreadCount = safeNotifications.filter(n => n && !(n.is_read || (n as any).read)).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-400" />
            مركز التنبيهات والإشعارات ({unreadCount} جديد)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            تنبيهات انقطاع البث، اقتراب انتهاء اشتراكات المستخدمين، وتجاوز عدد الاتصالات
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5 text-indigo-400" />
            <span>تحديد الكل كمقروء</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {safeNotifications.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-400">
            <Bell className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-500" />
            <p className="text-sm font-semibold">لا توجد تنبيهات حالياً</p>
            <p className="text-xs text-slate-500 mt-1">جميع مصادر البث واشتراكات المستخدمين تعمل بصورة طبيعية</p>
          </div>
        ) : (
          safeNotifications.map((n) => {
            const isRead = !!(n.is_read || (n as any).read);
            return (
              <div
                key={n.id}
                className={`p-4 rounded-2xl border transition flex items-start justify-between gap-4 ${
                  !isRead
                    ? 'bg-slate-900 border-indigo-500/40 shadow-sm'
                    : 'bg-slate-900/60 border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                      n.type === 'error'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : n.type === 'warning'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    }`}
                  >
                    {n.type === 'error' ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : n.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-xs font-bold text-white">{n.title}</h4>
                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mb-1.5">{n.message}</p>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(n.created_at).toLocaleString('ar-EG')}
                    </span>
                  </div>
                </div>

                {!isRead && (
                  <button
                    onClick={() => onMarkRead(n.id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-indigo-400 transition cursor-pointer"
                    title="تحديد كمقروء"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
