import React, { useState, useEffect, useRef } from 'react';
import { Settings, Server, ShieldCheck, Key, Globe, RefreshCw, Check, Copy, ExternalLink, Code2, AlertTriangle, Radio, Wifi, Database, Download, Upload, HardDrive, Lock, EyeOff, ShieldAlert } from 'lucide-react';
import { ServerSettings } from '../types';
import { api } from '../services/api';

interface SettingsViewProps {
  serverHost: string;
  onUpdateServerHost?: (newHost: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ serverHost, onUpdateServerHost }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [customHost, setCustomHost] = useState(serverHost);
  const [adminPath, setAdminPath] = useState('/admin');
  const [hideAdminOnRoot, setHideAdminOnRoot] = useState(false);
  const [serverName, setServerName] = useState('IPTV Stream Management Core');
  const [checkInterval, setCheckInterval] = useState('180');
  const [timezone, setTimezone] = useState('UTC+3 (Riyadh/Cairo)');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const restoreFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.getSettings().then(settings => {
      if (settings.host_url && !settings.host_url.includes('localhost')) {
        setCustomHost(settings.host_url);
      } else {
        setCustomHost(serverHost);
      }
      if (settings.admin_path) setAdminPath(settings.admin_path);
      if (settings.hide_admin_on_root !== undefined) setHideAdminOnRoot(settings.hide_admin_on_root);
      if (settings.server_name) setServerName(settings.server_name);
      if (settings.auto_monitor_interval_sec) setCheckInterval(String(settings.auto_monitor_interval_sec));
      if (settings.timezone) setTimezone(settings.timezone);
    }).catch(() => {
      setCustomHost(serverHost);
    });
  }, [serverHost]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleExportDatabase = async () => {
    try {
      const res = await fetch('/api/database/export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iptv_database_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupStatus('تم تصدير النسخة الاحتياطية بنجاح!');
      setTimeout(() => setBackupStatus(null), 4000);
    } catch (err) {
      console.error(err);
      alert('فشل تصدير النسخة الاحتياطية');
    }
  };

  const handleImportDatabase = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const jsonData = JSON.parse(text);
      const res = await api.importFullDatabase(jsonData);
      if (res.success) {
        setBackupStatus(`تمت استعادة قاعدة البيانات بنجاح (${res.channelsCount} قناة)! جارِ تحديث الصفحة...`);
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        alert('فشل استيراد قاعدة البيانات');
      }
    } catch (err) {
      console.error(err);
      alert('الملف المحدد غير صالح كملف JSON لقاعدة البيانات');
    } finally {
      if (restoreFileRef.current) restoreFileRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const cleanHost = customHost.trim().replace(/\/$/, '');
      let cleanAdminPath = adminPath.trim();
      if (!cleanAdminPath.startsWith('/')) cleanAdminPath = '/' + cleanAdminPath;
      if (cleanAdminPath === '/') cleanAdminPath = '/admin';

      await api.updateSettings({
        host_url: cleanHost,
        admin_path: cleanAdminPath,
        hide_admin_on_root: hideAdminOnRoot,
        server_name: serverName,
        auto_monitor_interval_sec: Number(checkInterval),
        timezone: timezone
      });
      if (onUpdateServerHost) {
        onUpdateServerHost(cleanHost);
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const effectiveHost = customHost.trim().replace(/\/$/, '') || serverHost;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-cyan-400" />
            إعدادات المنصة والهوست الخارجي (Custom Server Host & API)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            تخصيص عنوان الدومين/الخادم الخارجي للروابط، وإعداد فحص القنوات، وتكامل بروتوكول Xtream Codes
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
          <Check className="w-4 h-4" />
          <span>تم حفظ عنوان الخادم والإعدادات بنجاح وتحديث كافة الروابط المولّدة!</span>
        </div>
      )}

      {/* Host Configuration Panel */}
      <form onSubmit={handleSave} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            <span>تخصيص عنوان الخادم / الدومين الخارجي (Server Host / Domain)</span>
          </h3>
          <span className="text-[10px] bg-cyan-950 text-cyan-300 px-2.5 py-1 rounded-full border border-cyan-800 font-semibold">
            يعمل على أي متصفح وتطبيق خارجي
          </span>
        </div>

        {/* Host Configuration Panel */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <label className="block text-xs font-bold text-slate-200">
            عنوان الهوست الأساسي المستخدم في توليد روابط M3U وXtream Codes (Client Host URL):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customHost}
              onChange={(e) => setCustomHost(e.target.value)}
              placeholder="https://your-domain.com أو https://my-iptv-server.com"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-cyan-500/50 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
              dir="ltr"
              required
            />
            <button
              type="button"
              onClick={() => setCustomHost(window.location.origin)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer"
              title="استخدام رابط المتصفح الحالي"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>استعادة الرابط الحالي</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 space-y-1">
            <p className="flex items-center gap-1 text-slate-300">
              💡 <strong>فصل عنوان الهوست:</strong> هذا الرابط هو الذي يُعطى للزبائن في روابط M3U ومعلومات Xtream Codes. يظل ثابتاً ومستقلاً تماماً عن مسار لوحة التحكم.
            </p>
          </div>
        </div>

        {/* Secret Admin Path Panel */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-slate-950 to-indigo-950/40 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              المسار السري للوحة التحكم (Admin Secret Path):
            </label>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30 font-mono">
              حماية وسرية
            </span>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <input
                type="text"
                value={adminPath}
                onChange={(e) => setAdminPath(e.target.value)}
                placeholder="/admin_secret أو /manager_7319 أو /cpanel"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-amber-500/50 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                dir="ltr"
                required
              />
            </div>
            <p className="text-[11px] text-slate-300">
              الرابط السري المباشر للدخول للوحة الإدارة: <span className="font-mono text-amber-300 font-bold" dir="ltr">{window.location.origin}{adminPath.startsWith('/') ? adminPath : '/' + adminPath}</span>
            </p>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-white">إخفاء لوحة التحكم عن الرابط الرئيسي (Root URL Hiding)</p>
              <p className="text-[11px] text-slate-400">
                عند التفعيل، سيفتح الرابط الرئيسي <span className="font-mono text-cyan-300" dir="ltr">{window.location.origin}/</span> بوابة المشتركين ومشغل البث للمستخدمين بدلاً من شاشة دخول الإدارة، ولا يمكن فتح الإدارة إلا عبر المسار السري.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 mr-4">
              <input
                type="checkbox"
                checked={hideAdminOnRoot}
                onChange={(e) => setHideAdminOnRoot(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">اسم السيرفر / المنصة</label>
            <input
              type="text"
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">المنطقة الزمنية (Timezone)</label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1.5">فحص البث الآلي (بالثواني)</label>
            <select
              value={checkInterval}
              onChange={(e) => setCheckInterval(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            >
              <option value="60">كل دقيقة (60s)</option>
              <option value="180">كل 3 دقائق (180s)</option>
              <option value="300">كل 5 دقائق (300s)</option>
              <option value="600">كل 10 دقائق (600s)</option>
            </select>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5">
          <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>إقرار الامتثال والترخيص القانوني</span>
          </h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            تم تصميم هذه المنصة لإدارة وتنظيم مصادر البث التلفزيوني المرخصة أو المصرح بها قانونياً. تلتزم المنصة بتشفير بيانات الاعتماد وتأمين الوصول عبر المصادقة المقيدة لمنع إعادة التوزيع غير المصرح به.
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{isLoading ? 'جاري الحفظ...' : 'حفظ الإعدادات وتحديث الروابط'}</span>
          </button>
        </div>
      </form>

      {/* Xtream Codes & API Endpoints Specification */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Code2 className="w-4 h-4 text-purple-400" />
          <span>نقاط نهاية Xtream Codes API المتوافقة (Endpoints Integration)</span>
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          الخادم يدعم بالكامل معيار <strong>Xtream Codes API v2</strong> المتوافق مع كافة مشغلات IPTV العالمية (مثل: IPTV Smarters Pro، TiviMate، XCIPTV، IBO Player، VLC):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          {/* Endpoint 1: Auth & User Info */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-cyan-400 font-bold">1. Authentication & Server Info</span>
              <button
                onClick={() => copyToClipboard(`${effectiveHost}/player_api.php?username=USER&password=PASS`, 'ep1')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-400 hover:text-white transition"
              >
                {copiedKey === 'ep1' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 break-all" dir="ltr">
              GET {effectiveHost}/player_api.php?username=...&password=...
            </p>
          </div>

          {/* Endpoint 2: Live Streams List */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-purple-400 font-bold">2. Live Streams (JSON)</span>
              <button
                onClick={() => copyToClipboard(`${effectiveHost}/player_api.php?username=USER&password=PASS&action=get_live_streams`, 'ep2')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-400 hover:text-white transition"
              >
                {copiedKey === 'ep2' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 break-all" dir="ltr">
              GET {effectiveHost}/player_api.php?username=...&password=...&action=get_live_streams
            </p>
          </div>

          {/* Endpoint 3: Live Categories */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-emerald-400 font-bold">3. Live Categories</span>
              <button
                onClick={() => copyToClipboard(`${effectiveHost}/player_api.php?username=USER&password=PASS&action=get_live_categories`, 'ep3')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-400 hover:text-white transition"
              >
                {copiedKey === 'ep3' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 break-all" dir="ltr">
              GET {effectiveHost}/player_api.php?username=...&password=...&action=get_live_categories
            </p>
          </div>

          {/* Endpoint 4: Direct M3U Playlist */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-amber-400 font-bold">4. M3U / M3U_PLUS Playlist</span>
              <button
                onClick={() => copyToClipboard(`${effectiveHost}/get.php?username=USER&password=PASS&type=m3u_plus&output=m3u8`, 'ep4')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600 text-slate-400 hover:text-white transition"
              >
                {copiedKey === 'ep4' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 break-all" dir="ltr">
              GET {effectiveHost}/get.php?username=...&password=...&type=m3u_plus
            </p>
          </div>
        </div>
      </div>

      {/* Database Backup & Persistence Management */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <input
          type="file"
          ref={restoreFileRef}
          onChange={handleImportDatabase}
          accept=".json"
          className="hidden"
        />

        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-white">النسخ الاحتياطي والحفظ الدائم لقاعدة البيانات (Backup & Persistence)</h3>
              <p className="text-xs text-slate-400">حفظ فوري ذري لكل القنوات والباقات والحسابات، مع إمكانية التصدير والاستيراد بنقرة واحدة</p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-800 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            حفظ ذري نشط
          </span>
        </div>

        {backupStatus && (
          <div className="p-3 rounded-xl bg-indigo-950/70 border border-indigo-500/50 text-indigo-200 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{backupStatus}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3">
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-cyan-400" />
                تصدير نسخة احتياطية كاملة (JSON)
              </h4>
              <p className="text-[11px] text-slate-400 mt-1">
                تنزيل ملف يحتوي على كافة القنوات والتصنيفات والمشتركين والباقات والإعدادات لحفظها على جهازك أو استعادتها في أي وقت.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportDatabase}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل النسخة الاحتياطية الآن</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3">
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-amber-400" />
                استعادة قاعدة البيانات من ملف (JSON)
              </h4>
              <p className="text-[11px] text-slate-400 mt-1">
                استعادة سريعة لجميع القنوات والمستخدمين والإعدادات المحفوظة مسبقاً في حال أردت إعادة تهيئة السيرفر.
              </p>
            </div>
            <button
              type="button"
              onClick={() => restoreFileRef.current?.click()}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>رفع واستعادة ملف النسخة الاحتياطية</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

