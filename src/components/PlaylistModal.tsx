import React, { useState, useEffect } from 'react';
import { X, FolderCheck, Check, Tv, Search, CheckSquare, Square } from 'lucide-react';
import { PlaylistPackage, Channel, Category } from '../types';

interface PlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<PlaylistPackage>) => Promise<void>;
  playlistToEdit?: PlaylistPackage | null;
  channels?: Channel[];
  categories?: Category[];
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  isOpen,
  onClose,
  onSave,
  playlistToEdit,
  channels = [],
  categories = []
}) => {
  const safeChannels = Array.isArray(channels) ? channels : [];
  const safeCategories = Array.isArray(categories) ? categories : [];

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [channelSearch, setChannelSearch] = useState('');
  const [selectedCatFilter, setSelectedCatFilter] = useState('ALL');
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (playlistToEdit) {
      setName(playlistToEdit.name || '');
      setDescription(playlistToEdit.description || '');
      setSelectedChannelIds(Array.isArray(playlistToEdit.channel_ids) ? playlistToEdit.channel_ids : []);
      setIsActive(playlistToEdit.is_active ?? true);
    } else {
      setName('');
      setDescription('');
      setSelectedChannelIds(safeChannels.map(c => c.id)); // Default select all
      setIsActive(true);
    }
    setError(null);
  }, [playlistToEdit, isOpen, safeChannels]);

  if (!isOpen) return null;

  const toggleChannel = (id: string) => {
    const current = Array.isArray(selectedChannelIds) ? selectedChannelIds : [];
    if (current.includes(id)) {
      setSelectedChannelIds(current.filter(cid => cid !== id));
    } else {
      setSelectedChannelIds([...current, id]);
    }
  };

  const selectAll = () => {
    setSelectedChannelIds(safeChannels.map(c => c.id));
  };

  const deselectAll = () => {
    setSelectedChannelIds([]);
  };

  const selectCategoryChannels = (catId: string) => {
    const catChannels = safeChannels.filter(c => c && c.category_id === catId).map(c => c.id);
    const combined = Array.from(new Set([...(selectedChannelIds || []), ...catChannels]));
    setSelectedChannelIds(combined);
  };

  const filteredChannels = safeChannels.filter(c => {
    if (!c) return false;
    const matchSearch = (c.name || '').toLowerCase().includes(channelSearch.toLowerCase());
    const matchCat = selectedCatFilter === 'ALL' || c.category_id === selectedCatFilter;
    return matchSearch && matchCat;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('اسم الباقة مطلوب');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        channel_ids: selectedChannelIds,
        is_active: isActive
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل حفظ الباقة');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="playlist-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div id="playlist-modal-container" className="relative w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <FolderCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {playlistToEdit ? 'تعديل باقة وقائمة تشغيل' : 'إنشاء باقة وقائمة تشغيل جديدة'}
              </h3>
              <p className="text-xs text-slate-400">تجميع القنوات في حزم مخصصة لإسنادها للمشتركين</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/20 text-rose-300 text-xs border border-rose-500/30">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              اسم الباقة <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: الباقة الرياضية والسينمائية VIP"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-hidden focus:border-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">وصف الباقة</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مثال: تشمل جميع قنوات الأفلام والرياضة بدقة 1080p و 4K"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden"
            />
          </div>

          {/* Channel Selection Header */}
          <div className="pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <label className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Tv className="w-4 h-4 text-purple-400" />
                  اختيار القنوات المضمنة في الباقة ({selectedChannelIds.length} من {channels.length} قناة)
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-cyan-300 transition"
                >
                  تحديد الكل
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-400 transition"
                >
                  إلغاء التحديد
                </button>
              </div>
            </div>

            {/* Quick Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={channelSearch}
                  onChange={(e) => setChannelSearch(e.target.value)}
                  placeholder="تصفية القنوات بالاسم..."
                  className="w-full pr-8 pl-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500"
                />
              </div>

              <select
                value={selectedCatFilter}
                onChange={(e) => setSelectedCatFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300"
              >
                <option value="ALL">جميع التصنيفات</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </select>
            </div>

            {/* Channel List Items Grid */}
            <div className="max-h-56 overflow-y-auto p-2 bg-slate-950 rounded-xl border border-slate-800 divide-y divide-slate-800/60 custom-scrollbar">
              {filteredChannels.map((ch) => {
                const isSelected = selectedChannelIds.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    onClick={() => toggleChannel(ch.id)}
                    className={`py-2 px-3 flex items-center justify-between transition cursor-pointer hover:bg-slate-900 rounded-lg ${
                      isSelected ? 'bg-purple-950/20 text-purple-200' : 'text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-purple-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-600" />
                      )}
                      <img
                        src={ch.logo_url}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-md object-cover bg-slate-900 border border-slate-800"
                      />
                      <span className="text-xs font-semibold text-white">{ch.name}</span>
                    </div>

                    <span className="text-[10px] font-mono text-slate-500">{ch.resolution}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Check className="w-4 h-4" />
              <span>{playlistToEdit ? 'تحديث الباقة' : 'إنشاء الباقة'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
