import React, { useState } from 'react';
import { Layers, Plus, Edit, Trash2, Check, X, Tv, Palette, Trophy, Film, Newspaper, Smile, Globe, Music, Shuffle } from 'lucide-react';
import { Category, Channel } from '../types';

interface CategoriesViewProps {
  categories?: Category[];
  channels?: Channel[];
  onAddCategory: (data: Partial<Category>) => Promise<void>;
  onUpdateCategory: (id: string, data: Partial<Category>) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories = [],
  channels = [],
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory
}) => {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeChannels = Array.isArray(channels) ? channels : [];

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [color, setColor] = useState('#3B82F6');
  const [order, setOrder] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const predefinedColors = ['#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#06B6D4', '#EF4444', '#6B7280', '#6366F1'];

  const handleStartAdd = () => {
    setNameAr('');
    setNameEn('');
    setColor(predefinedColors[Math.floor(Math.random() * predefinedColors.length)]);
    setOrder(safeCategories.length + 1);
    setEditingId(null);
    setShowAddForm(true);
  };

  const handleStartEdit = (cat: Category) => {
    setNameAr(cat.name_ar);
    setNameEn(cat.name_en);
    setColor(cat.color);
    setOrder(cat.order);
    setEditingId(cat.id);
    setShowAddForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;

    setIsSubmitting(true);
    try {
      if (editingId) {
        await onUpdateCategory(editingId, {
          name_ar: nameAr.trim(),
          name_en: nameEn.trim() || nameAr.trim(),
          color,
          order: Number(order) || 1
        });
      } else {
        await onAddCategory({
          name_ar: nameAr.trim(),
          name_en: nameEn.trim() || nameAr.trim(),
          color,
          order: Number(order) || (categories.length + 1),
          is_active: true
        });
      }
      setShowAddForm(false);
      setEditingId(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            إدارة تصنيفات ومجموعات القنوات ({categories.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            تقسيم القنوات إلى مجموعات منظمة (رياضية، إخبارية، وثائقية، إلخ)
          </p>
        </div>

        <button
          onClick={handleStartAdd}
          className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة تصنيف جديد</span>
        </button>
      </div>

      {/* Add / Edit Form Modal / Accordion */}
      {showAddForm && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-xl animate-in fade-in duration-150">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-cyan-400" />
              {editingId ? 'تعديل التصنيف' : 'إنشاء تصنيف جديد'}
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  الاسم بالعربية <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="مثال: الرياضة (Sports)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">الاسم بالإنجليزية</label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="مثال: Sports"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">الترتيب</label>
                <input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden"
                  min="1"
                />
              </div>
            </div>

            {/* Color Palette Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">لون التصنيف والأيقونة</label>
              <div className="flex flex-wrap items-center gap-2">
                {predefinedColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                      color === c ? 'border-white scale-110 shadow-md' : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{editingId ? 'تحديث التصنيف' : 'حفظ التصنيف'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {safeCategories.map((cat) => {
          const catChannels = safeChannels.filter(c => c && c.category_id === cat.id);
          const onlineCount = catChannels.filter(c => c && c.status === 'ONLINE' && c.is_active).length;

          return (
            <div
              key={cat.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md"
                    style={{ backgroundColor: `${cat.color}25`, color: cat.color }}
                  >
                    <Layers className="w-5 h-5" />
                  </div>

                  <span className="font-mono text-xs text-slate-500 font-bold">#{cat.order}</span>
                </div>

                <h3 className="font-bold text-white text-sm mb-0.5">{cat.name_ar}</h3>
                <p className="text-xs text-slate-400 font-mono mb-3">{cat.name_en}</p>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>عدد القنوات:</span>
                    <span className="font-bold text-white">{catChannels.length} قناة</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>تعمل أونلاين:</span>
                    <span className="font-bold text-emerald-400">{onlineCount} قنوات</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">ID: {cat.id}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleStartEdit(cat)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                    title="تعديل"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteCategory(cat.id)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
