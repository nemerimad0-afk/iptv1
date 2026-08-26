import React, { useState, useEffect } from 'react';
import { X, Users, Key, Calendar, Smartphone, Layers, FolderCheck, Check, Sparkles, RefreshCw, AlertCircle } from 'lucide-react';
import { SubscriberUser, Category, PlaylistPackage, Channel } from '../types';

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  userToEdit?: SubscriberUser | null;
  categories?: Category[];
  playlists?: PlaylistPackage[];
  channels?: Channel[];
}

export const UserModal: React.FC<UserModalProps> = ({
  isOpen,
  onClose,
  onSave,
  userToEdit,
  categories = [],
  playlists = [],
  channels = []
}) => {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safePlaylists = Array.isArray(playlists) ? playlists : [];
  const safeChannels = Array.isArray(channels) ? channels : [];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [durationPreset, setDurationPreset] = useState('30');
  const [customExpireDate, setCustomExpireDate] = useState('');
  const [allowedDevices, setAllowedDevices] = useState<number>(1);
  const [selectedPlaylists, setSelectedPlaylists] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateRandomCredentials = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const randomUser = `user_${randomNum}`;
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789!@#';
    let randomPass = '';
    for (let i = 0; i < 8; i++) {
      randomPass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setUsername(randomUser);
    setPassword(randomPass);
  };

  useEffect(() => {
    if (userToEdit) {
      setUsername(userToEdit.username);
      setPassword(userToEdit.password);
      setAllowedDevices(userToEdit.allowed_devices || 1);
      setSelectedPlaylists(userToEdit.allowed_playlist_ids || []);
      setSelectedCategories(userToEdit.allowed_category_ids || []);
      setNotes(userToEdit.notes || '');
      setCustomExpireDate(userToEdit.expire_date.split('T')[0]);
      setDurationPreset('custom');
    } else {
      generateRandomCredentials();
      setDurationPreset('30');
      setAllowedDevices(1);
      setSelectedPlaylists(playlists.map(p => p.id));
      setSelectedCategories([]);
      setNotes('اشتراك شهري عادي');
    }
    setError(null);
  }, [userToEdit, isOpen, playlists]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('اسم المستخدم وكلمة المرور مطلوبة');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let expireDateIso: string | undefined;
      if (durationPreset === 'custom' && customExpireDate) {
        expireDateIso = new Date(customExpireDate + 'T23:59:59').toISOString();
      }

      await onSave({
        username: username.trim(),
        password: password.trim(),
        duration_days: durationPreset !== 'custom' ? Number(durationPreset) : undefined,
        expire_date: expireDateIso,
        allowed_devices: Number(allowedDevices) || 1,
        allowed_playlist_ids: selectedPlaylists,
        allowed_category_ids: selectedCategories,
        notes: notes.trim()
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'فشل حفظ بيانات المستخدم');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="user-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
      <div id="user-modal-container" className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {userToEdit ? 'تعديل بيانات حساب المستخدم' : 'إنشاء حساب مستخدم IPTV جديد'}
              </h3>
              <p className="text-xs text-slate-400">توليد بيانات الدخول وتحديد مدة الاشتراك وعدد الاتصالات المتزامنة</p>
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
            <div className="p-3 rounded-xl bg-rose-500/20 text-rose-300 text-xs border border-rose-500/30 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Row 1: Username & Password with Auto-generate */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  اسم المستخدم (Username) <span className="text-rose-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateRandomCredentials}
                  className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  توليد تلقائي
                </button>
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="مثال: user123"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:outline-hidden focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                <Key className="w-3.5 h-3.5 text-cyan-400" />
                كلمة المرور (Password) <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="كلمة مرور الدخول للمشغلات"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:outline-hidden focus:border-cyan-500"
                required
              />
            </div>
          </div>

          {/* Row 2: Duration Presets & Max Connections */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                فترة صلاحية الاشتراك (Duration)
              </label>
              <select
                value={durationPreset}
                onChange={(e) => setDurationPreset(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden focus:border-cyan-500"
              >
                <option value="1">تجربة 24 ساعة (1 Day Trial)</option>
                <option value="7">أسبوع واحد (7 Days)</option>
                <option value="30">شهر واحد (30 Days)</option>
                <option value="90">3 شهور (Quarterly)</option>
                <option value="180">6 شهور (Semi-Annual)</option>
                <option value="365">سنة كاملة (1 Year Annual)</option>
                <option value="custom">تاريخ مخصص...</option>
              </select>

              {durationPreset === 'custom' && (
                <input
                  type="date"
                  value={customExpireDate}
                  onChange={(e) => setCustomExpireDate(e.target.value)}
                  className="mt-2 w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  required
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                أقصى عدد اتصالات متزامنة (Allowed Devices)
              </label>
              <select
                value={allowedDevices}
                onChange={(e) => setAllowedDevices(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden"
              >
                <option value="1">جهاز واحد (1 Concurrent Stream)</option>
                <option value="2">جهازين (2 Concurrent Streams)</option>
                <option value="3">3 أجهزة (3 Streams)</option>
                <option value="5">5 أجهزة - باقة عائلية (5 Streams)</option>
                <option value="10">10 أجهزة - باقة غير محدودة (10 Streams)</option>
              </select>
            </div>
          </div>

          {/* Row 3: Assigned Packages / Playlists */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1">
              <FolderCheck className="w-3.5 h-3.5 text-purple-400" />
              الباقات المصرح بها للمستخدم (Assigned Playlists)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {safePlaylists.map((pl) => {
                const currentSelected = Array.isArray(selectedPlaylists) ? selectedPlaylists : [];
                const isSelected = currentSelected.includes(pl.id);
                const plChannelCount = Array.isArray(pl.channel_ids) ? pl.channel_ids.length : 0;
                return (
                  <div
                    key={pl.id}
                    onClick={() => {
                      if (isSelected) {
                        setSelectedPlaylists(currentSelected.filter(id => id !== pl.id));
                      } else {
                        setSelectedPlaylists([...currentSelected, pl.id]);
                      }
                    }}
                    className={`p-3 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                      isSelected
                        ? 'bg-purple-950/30 border-purple-500/50 text-purple-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold block">{pl.name}</span>
                      <span className="text-[10px] text-slate-400">{plChannelCount} قنوات</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-purple-400" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">ملاحظات على الحساب</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: مشترك عبر واتساب / باقة سنوية..."
              rows={2}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-hidden"
            />
          </div>

          {/* Submit */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Check className="w-4 h-4" />
              <span>{userToEdit ? 'حفظ التعديلات' : 'إنشاء المستخدم'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
