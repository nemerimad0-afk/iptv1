import React, { useState, useMemo, useRef } from 'react';
import { 
  Tv, 
  Search, 
  Plus, 
  Play, 
  Edit, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Power,
  Grid,
  List,
  DownloadCloud,
  CheckSquare,
  Square,
  ShieldCheck,
  Save,
  Upload
} from 'lucide-react';
import { Channel, Category } from '../types';

interface ChannelsViewProps {
  channels?: Channel[];
  categories?: Category[];
  onOpenAddModal: () => void;
  onOpenImportModal: () => void;
  onEditChannel: (channel: Channel) => void;
  onDeleteChannel: (channelId: string) => void;
  onDeleteChannelsBatch?: (channelIds: string[]) => Promise<void>;
  onClearAllChannels?: () => Promise<void>;
  onExportBackup?: () => void;
  onImportBackup?: (file: File) => Promise<void>;
  onToggleActive: (channelId: string) => void;
  onCheckChannel: (channelId: string) => void;
  onCheckAllChannels: () => void;
  onPreviewChannel: (channel: Channel) => void;
  isCheckingAll: boolean;
}

export const ChannelsView: React.FC<ChannelsViewProps> = ({
  channels = [],
  categories = [],
  onOpenAddModal,
  onOpenImportModal,
  onEditChannel,
  onDeleteChannel,
  onDeleteChannelsBatch,
  onClearAllChannels,
  onExportBackup,
  onImportBackup,
  onToggleActive,
  onCheckChannel,
  onCheckAllChannels,
  onPreviewChannel,
  isCheckingAll
}) => {
  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeCategories = Array.isArray(categories) ? categories : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    safeCategories.forEach(c => {
      if (c && c.id) map.set(c.id, c);
    });
    return map;
  }, [safeCategories]);

  const filteredChannels = useMemo(() => {
    return safeChannels.filter(ch => {
      if (!ch) return false;
      // Search
      const matchesSearch = 
        (ch.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ch.country && ch.country.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (ch.language && ch.language.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (ch.stream_url && ch.stream_url.toLowerCase().includes(searchQuery.toLowerCase()));

      // Category
      const matchesCat = selectedCategory === 'ALL' || ch.category_id === selectedCategory;

      // Status
      const matchesStatus = 
        selectedStatus === 'ALL' ||
        (selectedStatus === 'ONLINE' && ch.status === 'ONLINE' && ch.is_active) ||
        (selectedStatus === 'OFFLINE' && ch.status === 'OFFLINE' && ch.is_active) ||
        (selectedStatus === 'ERROR' && ch.status === 'ERROR' && ch.is_active) ||
        (selectedStatus === 'DISABLED' && !ch.is_active);

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [safeChannels, searchQuery, selectedCategory, selectedStatus]);

  const handleSingleCheck = async (id: string) => {
    setCheckingId(id);
    try {
      await onCheckChannel(id);
    } finally {
      setCheckingId(null);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredChannels.length && filteredChannels.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredChannels.map(c => c.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`هل أنت متأكد من رغبتك في حذف ${selectedIds.size} قناة محددة نهائياً من قاعدة البيانات ومصادر البث؟`)) return;
    
    setIsProcessingBulk(true);
    try {
      if (onDeleteChannelsBatch) {
        await onDeleteChannelsBatch(Array.from(selectedIds));
      } else {
        for (const id of Array.from(selectedIds)) {
          await onDeleteChannel(id);
        }
      }
      setSelectedIds(new Set());
    } finally {
      setIsProcessingBulk(false);
    }
  };

  const handleClearAll = async () => {
    if (safeChannels.length === 0) return;
    if (!window.confirm(`تحذير: سيتم حذف جميع القنوات (${safeChannels.length} قناة) نهائياً من الخادم ومصادر البث. هل أنت متأكد؟`)) return;
    
    setIsProcessingBulk(true);
    try {
      if (onClearAllChannels) {
        await onClearAllChannels();
      }
      setSelectedIds(new Set());
    } finally {
      setIsProcessingBulk(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (onImportBackup) {
      setIsProcessingBulk(true);
      try {
        await onImportBackup(file);
      } finally {
        setIsProcessingBulk(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const isAllSelected = filteredChannels.length > 0 && selectedIds.size === filteredChannels.length;

  return (
    <div className="space-y-6 pb-12">
      {/* Hidden file input for backup restore */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".json" 
        className="hidden" 
      />

      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-800/60 p-4 rounded-xl border border-slate-700">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Tv className="w-5 h-5 text-indigo-400" />
              قائمة القنوات ومصادر البث ({channels.length} قناة)
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              حفظ دائم
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            إدارة روابط HLS/M3U8 وتحديث المصادر والتحقق التلقائي مع حفظ دائم فوري للتعديلات والحذف
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Backup / Export Button */}
          {onExportBackup && (
            <button
              onClick={onExportBackup}
              title="تصدير نسخة احتياطية من جميع القنوات والإعدادات"
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-cyan-400" />
              <span>نسخ احتياطي (JSON)</span>
            </button>
          )}

          {/* Restore / Import Backup Button */}
          {onImportBackup && (
            <button
              onClick={() => fileInputRef.current?.click()}
              title="استعادة قاعدة البيانات من ملف JSON سابق"
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>استعادة نسخة</span>
            </button>
          )}

          <button
            onClick={onCheckAllChannels}
            disabled={isCheckingAll}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isCheckingAll ? 'animate-spin' : ''}`} />
            <span>{isCheckingAll ? 'جارِ الفحص...' : 'فحص القنوات'}</span>
          </button>

          <button
            onClick={onOpenImportModal}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition cursor-pointer"
          >
            <DownloadCloud className="w-4 h-4" />
            <span>استيراد قنوات</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة قناة</span>
          </button>
        </div>
      </div>

      {/* Bulk Action Bar (Visible when channels are selected) */}
      {selectedIds.size > 0 && (
        <div className="p-3.5 rounded-xl bg-indigo-950/80 border border-indigo-500/50 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold text-white">
              تم تحديد {selectedIds.size} من أصل {filteredChannels.length} قناة
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds(new Set())}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
            >
              إلغاء التحديد
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={isProcessingBulk}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-rose-600/30 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isProcessingBulk ? 'جارِ الحذف...' : `حذف المحدد (${selectedIds.size}) نهائياً`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث عن قناة بالاسم، الدولة، أو اللغة..."
            className="w-full pl-4 pr-10 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Selector */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 focus:outline-hidden focus:border-indigo-500"
          >
            <option value="ALL">جميع التصنيفات ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar}
              </option>
            ))}
          </select>

          {/* Status Selector */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 focus:outline-hidden focus:border-indigo-500"
          >
            <option value="ALL">جميع الحالات</option>
            <option value="ONLINE">تعمل (Online)</option>
            <option value="OFFLINE">متوقفة (Offline)</option>
            <option value="ERROR">خطأ وصول (Error)</option>
            <option value="DISABLED">معطلة يدوياً (Disabled)</option>
          </select>

          {/* Delete All Button */}
          {safeChannels.length > 0 && (
            <button
              onClick={handleClearAll}
              disabled={isProcessingBulk}
              title="حذف جميع القنوات نهائياً من السيرفر"
              className="px-3 py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">حذف الكل</span>
            </button>
          )}

          {/* View Toggle */}
          <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded transition cursor-pointer ${
                viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="عرض جدولي"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded transition cursor-pointer ${
                viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="عرض بطاقات"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content: Table View or Grid View */}
      {filteredChannels.length === 0 ? (
        <div className="p-12 text-center bg-slate-800/40 rounded-xl border border-slate-700 text-slate-400">
          <Tv className="w-10 h-10 mx-auto mb-2 opacity-40 text-slate-500" />
          <p className="text-sm font-semibold">لم يتم العثور على قنوات تطابق البحث</p>
          <p className="text-xs text-slate-500 mt-1">جرّب تغيير كلمات البحث أو استيراد قنوات جديدة عبر رابط M3U / Xtream</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-slate-800/40 rounded-xl border border-slate-700 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-900/80 border-b border-slate-700 text-slate-400 font-medium uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-3 w-10 text-center">
                    <button 
                      onClick={toggleSelectAll}
                      className="text-slate-400 hover:text-white transition cursor-pointer"
                      title={isAllSelected ? "إلغاء تحديد الكل" : "تحديد الكل"}
                    >
                      {isAllSelected ? (
                        <CheckSquare className="w-4 h-4 text-indigo-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3.5 px-4 font-medium">#</th>
                  <th className="py-3.5 px-4 font-medium">القناة والشعار</th>
                  <th className="py-3.5 px-4 font-medium">التصنيف</th>
                  <th className="py-3.5 px-4 font-medium">البروتوكول والجودة</th>
                  <th className="py-3.5 px-4 font-medium">الدولة / اللغة</th>
                  <th className="py-3.5 px-4 font-medium">حالة البث</th>
                  <th className="py-3.5 px-4 font-medium">الجاهزية / الاستجابة</th>
                  <th className="py-3.5 px-4 font-medium text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filteredChannels.map((ch, idx) => {
                  const cat = categoryMap.get(ch.category_id);
                  const isChecking = checkingId === ch.id;
                  const isSelected = selectedIds.has(ch.id);
                  return (
                    <tr
                      key={ch.id}
                      className={`hover:bg-slate-800/40 transition ${!ch.is_active ? 'opacity-50' : ''} ${isSelected ? 'bg-indigo-950/30' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-3 text-center">
                        <button
                          onClick={() => toggleSelectOne(ch.id)}
                          className="text-slate-400 hover:text-white transition cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500" />
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-500">{idx + 1}</td>

                      {/* Logo & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={ch.logo_url}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-lg object-cover bg-slate-950 border border-slate-800 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-white text-sm block">{ch.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono truncate max-w-[200px] block" dir="ltr">
                              {ch.stream_url}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4">
                        {cat ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border"
                            style={{
                              backgroundColor: `${cat.color}15`,
                              borderColor: `${cat.color}35`,
                              color: cat.color
                            }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cat.color }} />
                            {cat.name_ar.split('(')[0]}
                          </span>
                        ) : (
                          <span className="text-slate-500">عام</span>
                        )}
                      </td>

                      {/* Protocol & Resolution */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-mono text-cyan-300 font-bold">{ch.stream_type}</span>
                          <span className="text-[10px] text-slate-400">{ch.resolution}</span>
                        </div>
                      </td>

                      {/* Country & Language */}
                      <td className="py-3.5 px-4 text-slate-300">
                        <div>
                          <span>{ch.country}</span>
                          <span className="text-[10px] text-slate-500 block">{ch.language}</span>
                        </div>
                      </td>

                      {/* Stream Status */}
                      <td className="py-3.5 px-4">
                        {!ch.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                            معطلة
                          </span>
                        ) : ch.status === 'ONLINE' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            ONLINE
                          </span>
                        ) : ch.status === 'OFFLINE' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                            <XCircle className="w-3 h-3" />
                            OFFLINE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            <AlertTriangle className="w-3 h-3" />
                            {ch.status}
                          </span>
                        )}
                      </td>

                      {/* Uptime & Response Time */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <span className="font-mono text-xs font-bold text-slate-200">
                            {ch.uptime_percentage}% جاهزية
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            {ch.response_time_ms ? `${ch.response_time_ms}ms` : '-'}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Live Video Preview */}
                          <button
                            onClick={() => onPreviewChannel(ch)}
                            title="تشغيل في المشغل المدمج"
                            className="p-2 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>

                          {/* Quick Stream Health Check */}
                          <button
                            onClick={() => handleSingleCheck(ch.id)}
                            disabled={isChecking}
                            title="فحص فوري للمصدر"
                            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-cyan-400 hover:bg-slate-700 transition cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin text-cyan-400' : ''}`} />
                          </button>

                          {/* Toggle Active */}
                          <button
                            onClick={() => onToggleActive(ch.id)}
                            title={ch.is_active ? 'تعطيل القناة' : 'تفعيل القناة'}
                            className={`p-2 rounded-lg transition cursor-pointer ${
                              ch.is_active
                                ? 'bg-slate-800 text-slate-400 hover:text-amber-400 hover:bg-amber-950/40'
                                : 'bg-amber-950/60 text-amber-400 border border-amber-800/60 hover:bg-amber-600 hover:text-white'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => onEditChannel(ch)}
                            title="تعديل القناة"
                            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => onDeleteChannel(ch.id)}
                            title="حذف القناة نهائياً"
                            className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grid Cards View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChannels.map((ch) => {
            const cat = categoryMap.get(ch.category_id);
            const isChecking = checkingId === ch.id;
            const isSelected = selectedIds.has(ch.id);
            return (
              <div
                key={ch.id}
                className={`p-5 rounded-2xl bg-slate-900 border transition flex flex-col justify-between ${
                  isSelected ? 'border-indigo-500 bg-indigo-950/20' : 'border-slate-800 hover:border-slate-700'
                } ${!ch.is_active ? 'opacity-60' : ''}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleSelectOne(ch.id)}
                        className="text-slate-400 hover:text-white transition cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500" />
                        )}
                      </button>
                      <img
                        src={ch.logo_url}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover bg-slate-950 border border-slate-800 shrink-0"
                      />
                      <div>
                        <h3 className="font-bold text-white text-sm line-clamp-1">{ch.name}</h3>
                        {cat && (
                          <span
                            className="inline-block text-[10px] font-semibold mt-0.5"
                            style={{ color: cat.color }}
                          >
                            {cat.name_ar}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        ch.status === 'ONLINE'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {ch.status}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 mb-3 space-y-1 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>البروتوكول والجودة:</span>
                      <span className="font-mono text-cyan-300 font-bold">{ch.stream_type} • {ch.resolution}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>الدولة واللغة:</span>
                      <span className="text-slate-300">{ch.country} • {ch.language}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>نسبة الجاهزية:</span>
                      <span className="text-emerald-400 font-mono font-bold">{ch.uptime_percentage}% ({ch.response_time_ms || 0}ms)</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onPreviewChannel(ch)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>تشغيل مباشر</span>
                  </button>

                  <button
                    onClick={() => handleSingleCheck(ch.id)}
                    disabled={isChecking}
                    className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-cyan-400 transition cursor-pointer"
                    title="فحص"
                  >
                    <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin text-cyan-400' : ''}`} />
                  </button>

                  <button
                    onClick={() => onEditChannel(ch)}
                    className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                    title="تعديل"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onDeleteChannel(ch.id)}
                    className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="حذف نهائي"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
