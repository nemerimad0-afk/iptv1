import React, { useState, useMemo } from 'react';
import { 
  X, 
  DownloadCloud, 
  Server, 
  FileText, 
  Check, 
  Search, 
  Filter, 
  Play, 
  Layers, 
  Tv, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  Globe, 
  Eye, 
  Sparkles,
  Zap,
  Clock,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { Category, ImportedChannelCandidate, XtreamServerAuthInfo } from '../types';
import { api } from '../services/api';

interface ImportChannelsModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSuccess: (count: number) => void;
}

type ImportSourceTab = 'm3u' | 'xtream';
type M3uInputMode = 'url' | 'text';

export const ImportChannelsModal: React.FC<ImportChannelsModalProps> = ({
  isOpen,
  onClose,
  categories = [],
  onSuccess
}) => {
  // Tabs & Mode
  const [sourceTab, setSourceTab] = useState<ImportSourceTab>('m3u');
  const [m3uMode, setM3uMode] = useState<M3uInputMode>('url');

  // Input states
  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uText, setM3uText] = useState('');
  const [xtreamHost, setXtreamHost] = useState('');
  const [xtreamUsername, setXtreamUsername] = useState('');
  const [xtreamPassword, setXtreamPassword] = useState('');

  // Fetching state
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Result state
  const [serverInfo, setServerInfo] = useState<XtreamServerAuthInfo | null>(null);
  const [candidateChannels, setCandidateChannels] = useState<ImportedChannelCandidate[]>([]);
  const [categoriesFound, setCategoriesFound] = useState<string[]>([]);
  const [selectedChannelIds, setSelectedChannelIds] = useState<Set<string>>(new Set());

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');

  // Import options
  const [autoCreateCategories, setAutoCreateCategories] = useState(true);
  const [defaultTargetCategoryId, setDefaultTargetCategoryId] = useState('');
  const [defaultResolution, setDefaultResolution] = useState('1080p FHD');
  const [defaultCountry, setDefaultCountry] = useState('Arabic / MENA');
  const [isActiveByDefault, setIsActiveByDefault] = useState(true);

  // Mini preview player state
  const [previewStreamUrl, setPreviewStreamUrl] = useState<string | null>(null);
  const [previewStreamName, setPreviewStreamName] = useState<string | null>(null);

  // Submitting state
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleFetchChannels = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFetchError(null);
    setIsFetching(true);
    setCandidateChannels([]);
    setServerInfo(null);
    setSelectedChannelIds(new Set());
    setImportResult(null);

    try {
      if (sourceTab === 'm3u') {
        if (m3uMode === 'url') {
          if (!m3uUrl.trim()) {
            throw new Error('يرجى كتابة أو لصق رابط قائمة M3U');
          }
          const res = await api.previewM3UImport({ url: m3uUrl.trim() });
          setCandidateChannels(res.channels || []);
          setCategoriesFound(res.categories_found || []);
          // Auto select all initially (up to 100 or all)
          setSelectedChannelIds(new Set(res.channels.map(c => c.id)));
        } else {
          if (!m3uText.trim()) {
            throw new Error('يرجى لصق نص كود M3U في المربع المخصص');
          }
          const res = await api.previewM3UImport({ m3u_text: m3uText.trim() });
          setCandidateChannels(res.channels || []);
          setCategoriesFound(res.categories_found || []);
          setSelectedChannelIds(new Set(res.channels.map(c => c.id)));
        }
      } else {
        // Xtream Codes
        if (!xtreamHost.trim() || !xtreamUsername.trim() || !xtreamPassword.trim()) {
          throw new Error('يرجى إدخال عنوان السيرفر واسم المستخدم وكلمة المرور');
        }
        const res = await api.previewXtreamImport({
          host: xtreamHost.trim(),
          username: xtreamUsername.trim(),
          password: xtreamPassword.trim()
        });
        setServerInfo(res.server_info || null);
        setCandidateChannels(res.channels || []);
        setCategoriesFound(res.categories_found || []);
        // Auto select all
        setSelectedChannelIds(new Set(res.channels.map(c => c.id)));
      }
    } catch (err: any) {
      setFetchError(err.message || 'حدث خطأ أثناء محاولة جلب القنوات من السيرفر');
    } finally {
      setIsFetching(false);
    }
  };

  // Filtered Candidate Channels
  const filteredCandidates = useMemo(() => {
    return candidateChannels.filter(ch => {
      const matchesSearch = 
        !searchQuery.trim() ||
        (ch.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ch.category_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ch.stream_url || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = 
        selectedCategoryFilter === 'ALL' || 
        ch.category_name === selectedCategoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [candidateChannels, searchQuery, selectedCategoryFilter]);

  // Selection handlers
  const toggleSelectChannel = (id: string) => {
    setSelectedChannelIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedChannelIds(prev => {
      const next = new Set(prev);
      filteredCandidates.forEach(c => next.add(c.id));
      return next;
    });
  };

  const deselectAllFiltered = () => {
    setSelectedChannelIds(prev => {
      const next = new Set(prev);
      filteredCandidates.forEach(c => next.delete(c.id));
      return next;
    });
  };

  const selectAllCategory = (catName: string) => {
    setSelectedChannelIds(prev => {
      const next = new Set(prev);
      candidateChannels.filter(c => c.category_name === catName).forEach(c => next.add(c.id));
      return next;
    });
  };

  const deselectAllCategory = (catName: string) => {
    setSelectedChannelIds(prev => {
      const next = new Set(prev);
      candidateChannels.filter(c => c.category_name === catName).forEach(c => next.delete(c.id));
      return next;
    });
  };

  // Execute Import
  const handleExecuteImport = async () => {
    if (selectedChannelIds.size === 0) {
      alert('يرجى تحديد قناة واحدة على الأقل للاستيراد');
      return;
    }

    setIsImporting(true);
    setImportResult(null);

    const channelsToImport = candidateChannels
      .filter(c => selectedChannelIds.has(c.id))
      .map(c => ({
        name: c.name,
        category_name: c.category_name,
        target_category_id: defaultTargetCategoryId || undefined,
        logo_url: c.logo_url,
        stream_url: c.stream_url,
        stream_type: c.stream_type,
        resolution: c.resolution || defaultResolution,
        country: c.country || defaultCountry,
        language: c.language || 'Arabic',
        is_active: isActiveByDefault
      }));

    try {
      const res = await api.batchImportChannels({
        channels: channelsToImport,
        auto_create_categories: autoCreateCategories,
        default_category_id: defaultTargetCategoryId || undefined,
        default_resolution: defaultResolution,
        default_country: defaultCountry,
        default_language: 'Arabic'
      });

      setImportResult({
        success: true,
        message: `تم استيراد ${res.imported_count} قناة بنجاح (${res.categories_created} تصنيف جديد)`
      });

      setTimeout(() => {
        onSuccess(res.imported_count);
        onClose();
      }, 1500);
    } catch (err: any) {
      setImportResult({
        success: false,
        message: err.message || 'فشل استيراد القنوات'
      });
    } finally {
      setIsImporting(false);
    }
  };

  const resetAll = () => {
    setCandidateChannels([]);
    setServerInfo(null);
    setSelectedChannelIds(new Set());
    setFetchError(null);
    setImportResult(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-4.5 bg-slate-800/80 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <DownloadCloud className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>استيراد قنوات من سيرفر IPTV خارجي</span>
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  M3U & Xtream Codes
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                اربط مع اشتراك السيرفر الخاص بك لجلب وتحديد القنوات وإضافتها إلى منصتك وموزع البث
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">

          {/* STEP 1: If no candidate channels fetched yet, show connection form */}
          {candidateChannels.length === 0 ? (
            <div className="space-y-6 max-w-3xl mx-auto">
              
              {/* Method Switcher Tabs */}
              <div className="grid grid-cols-2 gap-3 p-1.5 bg-slate-800/80 rounded-xl border border-slate-700">
                <button
                  type="button"
                  onClick={() => setSourceTab('m3u')}
                  className={`py-3 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2.5 transition cursor-pointer ${
                    sourceTab === 'm3u'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>الخيار الأول: رابط قائمة M3U / M3U8</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSourceTab('xtream')}
                  className={`py-3 px-4 rounded-lg text-xs font-bold flex items-center justify-center gap-2.5 transition cursor-pointer ${
                    sourceTab === 'xtream'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                >
                  <Server className="w-4 h-4" />
                  <span>الخيار الثاني: بيانات إكستريم (Xtream Codes API)</span>
                </button>
              </div>

              {/* M3U Form */}
              {sourceTab === 'm3u' && (
                <div className="bg-slate-800/40 p-5 rounded-xl border border-slate-700 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                      <Tv className="w-4 h-4 text-indigo-400" />
                      <span>إدخال رابط ملف M3U أو M3U Plus</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setM3uMode('url')}
                        className={`px-3 py-1 rounded-md text-xs transition ${
                          m3uMode === 'url' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        رابط URL مباشر
                      </button>
                      <button
                        type="button"
                        onClick={() => setM3uMode('text')}
                        className={`px-3 py-1 rounded-md text-xs transition ${
                          m3uMode === 'text' ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        لصق نص M3U المباشر
                      </button>
                    </div>
                  </div>

                  {m3uMode === 'url' ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        رابط ملف M3U الكامل من مزود IPTV:
                      </label>
                      <input
                        type="url"
                        value={m3uUrl}
                        onChange={(e) => setM3uUrl(e.target.value)}
                        placeholder="http://iptv-server.com:8080/get.php?username=YOUR_USER&password=YOUR_PASS&type=m3u_plus&output=ts"
                        className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 font-mono"
                        dir="ltr"
                      />
                      <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                        💡 يمكنك وضع رابط M3U أو M3U Plus المباشر الذي يحتوي على معلمات <code className="text-indigo-300">group-title</code> و <code className="text-indigo-300">tvg-logo</code> وسيقوم النظام بتحليل كافة القنوات وتصنيفاتها فوراً.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        محتوى ملف M3U:
                      </label>
                      <textarea
                        value={m3uText}
                        onChange={(e) => setM3uText(e.target.value)}
                        rows={6}
                        placeholder="#EXTM3U&#10;#EXTINF:-1 tvg-id=&quot;beIN1&quot; tvg-name=&quot;beIN Sports 1&quot; group-title=&quot;Sports&quot;,beIN Sports 1&#10;http://server:8080/live/user/pass/123.ts"
                        className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 font-mono"
                        dir="ltr"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Xtream Codes Form */}
              {sourceTab === 'xtream' && (
                <div className="bg-slate-800/40 p-5 rounded-xl border border-slate-700 space-y-4">
                  <div className="text-xs font-bold text-slate-200 flex items-center gap-2 border-b border-slate-700/60 pb-3">
                    <Server className="w-4 h-4 text-indigo-400" />
                    <span>بيانات الاتصال بسيرفر إكستريم (Xtream Codes)</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        رابط السيرفر (Server Host / URL مع المنفذ):
                      </label>
                      <input
                        type="text"
                        value={xtreamHost}
                        onChange={(e) => setXtreamHost(e.target.value)}
                        placeholder="http://iptv-domain.net:8080"
                        className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 font-mono"
                        dir="ltr"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        اسم المستخدم (Username):
                      </label>
                      <input
                        type="text"
                        value={xtreamUsername}
                        onChange={(e) => setXtreamUsername(e.target.value)}
                        placeholder="username"
                        className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 font-mono"
                        dir="ltr"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        كلمة المرور (Password):
                      </label>
                      <input
                        type="text"
                        value={xtreamPassword}
                        onChange={(e) => setXtreamPassword(e.target.value)}
                        placeholder="password"
                        className="w-full px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500 font-mono"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-indigo-950/40 border border-indigo-800/40 rounded-lg flex items-start gap-2.5">
                    <Zap className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-indigo-200/90 leading-relaxed">
                      سيتصل النظام مباشرة بواجهة <code className="text-white font-mono">/player_api.php</code> الخاصة بالسيرفر لجلب القنوات المباشرة والأقسام بدقة، مع فحص صلاحية الحساب والاتصالات المتاحة.
                    </p>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {fetchError && (
                <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3 text-red-400 text-xs">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-0.5">تعذر جلب القنوات:</span>
                    <span>{fetchError}</span>
                  </div>
                </div>
              )}

              {/* Submit Fetch Button */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
                >
                  إلغاء
                </button>

                <button
                  type="button"
                  onClick={() => handleFetchChannels()}
                  disabled={isFetching}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition cursor-pointer"
                >
                  {isFetching ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جارِ الاتصال وفحص القنوات...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>الاتصال وجلب القنوات من السيرفر</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          ) : (
            
            /* STEP 2: Channel Selection & Customization */
            <div className="space-y-5">
              
              {/* Server Info / Quick Stats Banner */}
              <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تم الاتصال بالسيرفر بنجاح</span>
                  </div>

                  <div className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Tv className="w-4 h-4 text-indigo-400" />
                    <span>إجمالي القنوات المكتشفة: </span>
                    <strong className="text-white text-sm">{candidateChannels.length}</strong>
                  </div>

                  <div className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    <span>الأقسام: </span>
                    <strong className="text-white text-sm">{categoriesFound.length}</strong>
                  </div>

                  {serverInfo && (
                    <>
                      {serverInfo.max_connections && (
                        <div className="text-slate-300 font-medium flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded-md border border-slate-700">
                          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                          <span>أجهزة متزامنة: {serverInfo.max_connections}</span>
                        </div>
                      )}
                      {serverInfo.exp_date && (
                        <div className="text-slate-300 font-medium flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded-md border border-slate-700">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>انتهاء الاشتراك: {new Date(serverInfo.exp_date).toLocaleDateString('ar-EG')}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <button
                  onClick={resetAll}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تغيير السيرفر / رابط آخر</span>
                </button>
              </div>

              {/* Import Configuration Card */}
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    إنشاء الأقسام تلقائياً:
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer mt-1.5">
                    <input
                      type="checkbox"
                      checked={autoCreateCategories}
                      onChange={(e) => setAutoCreateCategories(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
                    />
                    <span className="text-slate-300">نعم، إنشاء تصنيفات جديدة</span>
                  </label>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    أو ربطها بتصنيف محدد:
                  </label>
                  <select
                    value={defaultTargetCategoryId}
                    onChange={(e) => setDefaultTargetCategoryId(e.target.value)}
                    disabled={autoCreateCategories}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-50"
                  >
                    <option value="">-- حسب اسم القسم الأصلي --</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name_ar}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    جودة البث الافتراضية:
                  </label>
                  <select
                    value={defaultResolution}
                    onChange={(e) => setDefaultResolution(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200"
                  >
                    <option value="1080p FHD">1080p FHD</option>
                    <option value="4K UltraHD">4K UltraHD</option>
                    <option value="720p HD">720p HD</option>
                    <option value="1080p HEVC">1080p HEVC</option>
                    <option value="SD 576p">SD 576p</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    حالة القنوات بعد الإضافة:
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer mt-1.5">
                    <input
                      type="checkbox"
                      checked={isActiveByDefault}
                      onChange={(e) => setIsActiveByDefault(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
                    />
                    <span className="text-emerald-400 font-medium">مفعلة وجاهزة للبث فوراً</span>
                  </label>
                </div>
              </div>

              {/* Category Quick Select Pills */}
              {categoriesFound.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-400">تصفح سريع حسب التصنيف واختيار المجموعات:</span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-slate-900/60 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryFilter('ALL')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                        selectedCategoryFilter === 'ALL'
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      الكل ({candidateChannels.length})
                    </button>
                    {categoriesFound.map(cat => {
                      const count = candidateChannels.filter(c => c.category_name === cat).length;
                      const isSelectedCat = selectedCategoryFilter === cat;
                      return (
                        <div key={cat} className="flex items-center">
                          <button
                            type="button"
                            onClick={() => setSelectedCategoryFilter(cat)}
                            className={`px-2 py-1 rounded-r-md text-[11px] font-medium transition cursor-pointer ${
                              isSelectedCat
                                ? 'bg-indigo-600 text-white font-bold'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {cat} ({count})
                          </button>
                          <button
                            type="button"
                            title="تحديد كل قنوات هذا القسم"
                            onClick={() => selectAllCategory(cat)}
                            className="px-1.5 py-1 bg-slate-700/80 hover:bg-emerald-600 text-slate-300 hover:text-white rounded-l-md text-[10px] border-r border-slate-600/50 cursor-pointer"
                          >
                            ✓
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Search & Selection Controls */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-800/60 p-3 rounded-xl border border-slate-700">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث في القنوات باسم القناة أو الرابط..."
                    className="w-full pl-3 pr-9 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-300 font-bold px-2">
                    المحدد: <strong className="text-indigo-400">{selectedChannelIds.size}</strong> من {candidateChannels.length}
                  </span>

                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium cursor-pointer"
                  >
                    تحديد المعروض ({filteredCandidates.length})
                  </button>

                  <button
                    type="button"
                    onClick={deselectAllFiltered}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 text-xs cursor-pointer"
                  >
                    إلغاء التحديد
                  </button>
                </div>
              </div>

              {/* Mini Stream Preview Box if clicked */}
              {previewStreamUrl && (
                <div className="p-3 bg-indigo-950/60 border border-indigo-500/40 rounded-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="p-2 bg-indigo-600 rounded-lg text-white">
                      <Play className="w-4 h-4 fill-white" />
                    </div>
                    <div className="truncate text-xs">
                      <span className="font-bold text-white block truncate">{previewStreamName}</span>
                      <span className="text-[11px] text-indigo-300 font-mono truncate">{previewStreamUrl}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewStreamUrl(null);
                      setPreviewStreamName(null);
                    }}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs cursor-pointer"
                  >
                    إغلاق المعاينة
                  </button>
                </div>
              )}

              {/* Channels List Table */}
              <div className="border border-slate-700 rounded-xl overflow-hidden bg-slate-900/60 max-h-96 overflow-y-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-800/90 text-slate-300 font-semibold sticky top-0 z-10 border-b border-slate-700">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={filteredCandidates.length > 0 && filteredCandidates.every(c => selectedChannelIds.has(c.id))}
                          onChange={(e) => {
                            if (e.target.checked) selectAllFiltered();
                            else deselectAllFiltered();
                          }}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
                        />
                      </th>
                      <th className="p-3">القناة والشعار</th>
                      <th className="p-3">القسم الأصلي</th>
                      <th className="p-3">الجودة والصيغة</th>
                      <th className="p-3">رابط البث (Stream URL)</th>
                      <th className="p-3 text-center">معاينة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          لا توجد قنوات تطابق معايير البحث الحالية
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map(channel => {
                        const isSelected = selectedChannelIds.has(channel.id);
                        return (
                          <tr 
                            key={channel.id}
                            className={`transition hover:bg-slate-800/50 cursor-pointer ${
                              isSelected ? 'bg-indigo-950/20' : ''
                            }`}
                            onClick={() => toggleSelectChannel(channel.id)}
                          >
                            <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectChannel(channel.id)}
                                className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
                              />
                            </td>

                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={channel.logo_url}
                                  alt={channel.name}
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                  className="w-7 h-7 rounded-md object-contain bg-slate-800 border border-slate-700 p-0.5 shrink-0"
                                />
                                <span className="font-bold text-white">{channel.name}</span>
                              </div>
                            </td>

                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700/60 text-[11px]">
                                {channel.category_name}
                              </span>
                            </td>

                            <td className="p-3">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded-sm bg-indigo-500/20 text-indigo-300 font-bold text-[10px]">
                                  {channel.resolution}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-sm bg-slate-800 text-slate-400 font-mono text-[10px]">
                                  {channel.stream_type}
                                </span>
                              </div>
                            </td>

                            <td className="p-3 max-w-xs truncate font-mono text-[11px] text-slate-400" dir="ltr">
                              {channel.stream_url}
                            </td>

                            <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                title="معاينة رابط البث"
                                onClick={() => {
                                  setPreviewStreamUrl(channel.stream_url);
                                  setPreviewStreamName(channel.name);
                                }}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white transition cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Import Result Notification */}
              {importResult && (
                <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-bold ${
                  importResult.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-red-500/10 border-red-500/30 text-red-400'
                }`}>
                  {importResult.success ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  <span>{importResult.message}</span>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        {candidateChannels.length > 0 && (
          <div className="px-6 py-4 bg-slate-800/90 border-t border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-300">
              <span>تم اختيار </span>
              <strong className="text-white text-sm px-1 font-bold text-indigo-400">{selectedChannelIds.size}</strong>
              <span> قناة من أصل </span>
              <strong className="text-white px-1">{candidateChannels.length}</strong>
              <span> قناة مكتشفة</span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={isImporting}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition cursor-pointer"
              >
                إلغاء
              </button>

              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={isImporting || selectedChannelIds.size === 0}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جارِ الاستيراد وتحديث المنصة...</span>
                  </>
                ) : (
                  <>
                    <DownloadCloud className="w-4 h-4" />
                    <span>استيراد القنوات المحددة ({selectedChannelIds.size} قناة)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
