import React, { useState, useEffect } from 'react';
import { X, Tv, Link2, Image, Globe, Flag, Sparkles, Check, AlertCircle, RefreshCw, Layers } from 'lucide-react';
import { Channel, Category, StreamType } from '../types';

interface ChannelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (channelData: Partial<Channel>) => Promise<void>;
  channelToEdit?: Channel | null;
  categories: Category[];
}

export const ChannelModal: React.FC<ChannelModalProps> = ({
  isOpen,
  onClose,
  onSave,
  channelToEdit,
  categories
}) => {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [country, setCountry] = useState('Global');
  const [language, setLanguage] = useState('Arabic / English');
  const [logoUrl, setLogoUrl] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [streamType, setStreamType] = useState<StreamType>('HLS');
  const [resolution, setResolution] = useState('1080p FHD');
  const [order, setOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  const [isTestingStream, setIsTestingStream] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; ms?: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (channelToEdit) {
      setName(channelToEdit.name);
      setCategoryId(channelToEdit.category_id);
      setCountry(channelToEdit.country || 'Global');
      setLanguage(channelToEdit.language || 'Arabic');
      setLogoUrl(channelToEdit.logo_url || '');
      setStreamUrl(channelToEdit.stream_url);
      setStreamType(channelToEdit.stream_type || 'HLS');
      setResolution(channelToEdit.resolution || '1080p FHD');
      setOrder(channelToEdit.order || 1);
      setIsActive(channelToEdit.is_active);
      setNotes(channelToEdit.notes || '');
    } else {
      setName('');
      setCategoryId(categories[0]?.id || 'cat_general');
      setCountry('Global');
      setLanguage('Arabic / English');
      setLogoUrl('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=120&auto=format&fit=crop&q=80');
      setStreamUrl('');
      setStreamType('HLS');
      setResolution('1080p FHD');
      setOrder(1);
      setIsActive(true);
      setNotes('');
    }
    setTestResult(null);
    setFormError(null);
  }, [channelToEdit, isOpen, categories]);

  if (!isOpen) return null;

  const handleTestStream = async () => {
    if (!streamUrl) {
      setTestResult({ success: false, message: 'يرجى إدخال رابط مصدر البث أولاً' });
      return;
    }

    setIsTestingStream(true);
    setTestResult(null);
    const start = Date.now();

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(streamUrl, {
        method: 'GET',
        headers: { 'Range': 'bytes=0-512' },
        signal: controller.signal
      });
      clearTimeout(timeout);
      const ms = Date.now() - start;

      if (res.ok || res.status === 206 || res.status === 302 || res.status === 301) {
        setTestResult({
          success: true,
          message: `المصدر يعمل بنجاح! تم استلام الاستجابة في ${ms}ms (HTTP ${res.status})`,
          ms
        });
      } else {
        setTestResult({
          success: false,
          message: `خطأ في المصدر: رد الخادم بكود ${res.status} (${res.statusText})`
        });
      }
    } catch (e: any) {
      setTestResult({
        success: false,
        message: e.name === 'AbortError' ? 'انتهت مهلة الاتصال (Timeout)' : 'تعذر الوصول إلى الخادم أو قيود CORS'
      });
    } finally {
      setIsTestingStream(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('اسم القناة مطلوب');
      return;
    }
    if (!streamUrl.trim()) {
      setFormError('رابط مصدر البث مطلوب');
      return;
    }
    if (!categoryId) {
      setFormError('يرجى اختيار تصنيف القناة');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await onSave({
        name: name.trim(),
        category_id: categoryId,
        country: country.trim(),
        language: language.trim(),
        logo_url: logoUrl.trim(),
        stream_url: streamUrl.trim(),
        stream_type: streamType,
        resolution,
        order: Number(order) || 1,
        is_active: isActive,
        notes: notes.trim()
      });
      onClose();
    } catch (err: any) {
      setFormError(err.message || 'فشل حفظ القناة');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="channel-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div id="channel-modal-container" className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {channelToEdit ? 'تعديل بيانات القناة ومصدر البث' : 'إضافة قناة وبث جديد'}
              </h3>
              <p className="text-xs text-slate-400">إدخال مصادر البث المصرح بها وتحديد التصنيف والجودة</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Row 1: Name & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                اسم القناة <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: Sports World HD"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                التصنيف <span className="text-rose-400">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden focus:border-cyan-500"
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name_ar} - {cat.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Stream URL & Stream Type */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                رابط مصدر البث المباشر (Stream URL) <span className="text-rose-400">*</span>
              </label>

              <button
                type="button"
                onClick={handleTestStream}
                disabled={isTestingStream}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isTestingStream ? 'animate-spin' : ''}`} />
                {isTestingStream ? 'جارِ فحص الرابط...' : 'اختبار الرابط الآن'}
              </button>
            </div>

            <input
              type="url"
              value={streamUrl}
              onChange={(e) => {
                setStreamUrl(e.target.value);
                setTestResult(null);
              }}
              placeholder="https://example.com/live/stream/playlist.m3u8"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:outline-hidden focus:border-cyan-500 text-left"
              dir="ltr"
              required
            />

            {/* Test Result Message */}
            {testResult && (
              <div
                className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 border ${
                  testResult.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                {testResult.success ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Row 3: Protocol & Resolution & Order */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">نوع البروتوكول</label>
              <select
                value={streamType}
                onChange={(e) => setStreamType(e.target.value as StreamType)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden"
              >
                <option value="HLS">HLS (HTTP Live Streaming)</option>
                <option value="M3U8">M3U8 Manifest</option>
                <option value="HTTP">HTTP Direct Stream</option>
                <option value="HTTPS">HTTPS Secure Stream</option>
                <option value="RTMP">RTMP Stream</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">دقة البث (Resolution)</label>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden"
              >
                <option value="4K UltraHD">4K UltraHD (2160p)</option>
                <option value="1080p FHD">Full HD (1080p)</option>
                <option value="720p HD">HD Ready (720p)</option>
                <option value="576p SD">Standard (576p)</option>
                <option value="Multi-bitrate">Multi-bitrate Adaptive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">ترتيب الظهور</label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden"
                min="1"
              />
            </div>
          </div>

          {/* Row 4: Country, Language & Logo URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                الدولة / المنطقة
              </label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="مثال: Global / Saudi Arabia / Egypt"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                اللغة
              </label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="مثال: Arabic / English"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden"
              />
            </div>
          </div>

          {/* Logo URL */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
              <Image className="w-3.5 h-3.5 text-cyan-400" />
              رابط شعار القناة (Channel Logo URL)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:outline-hidden text-left"
                dir="ltr"
              />
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl object-cover bg-slate-950 border border-slate-700"
                />
              )}
            </div>
          </div>

          {/* Active Status Toggle */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">حالة تفعيل القناة للمشتركين</span>
              <span className="text-[11px] text-slate-400">عند التعطيل، لن تظهر في ملفات M3U للمستخدمين</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">ملاحظات الترخيص ومصدر البث</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: ترخيص Creative Commons CC-BY 3.0 معتمد / بث عام مجاني"
              rows={2}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md transition cursor-pointer flex items-center gap-2"
            >
              {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{channelToEdit ? 'حفظ التعديلات' : 'إضافة القناة'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
