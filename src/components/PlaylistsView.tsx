import React, { useState } from 'react';
import { FolderCheck, Plus, Edit, Trash2, Tv, Layers, Copy, Check, ExternalLink, Play } from 'lucide-react';
import { PlaylistPackage, Channel, Category } from '../types';

interface PlaylistsViewProps {
  playlists?: PlaylistPackage[];
  channels?: Channel[];
  categories?: Category[];
  onOpenAddModal: () => void;
  onEditPlaylist: (pl: PlaylistPackage) => void;
  onDeletePlaylist: (id: string) => Promise<void>;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  playlists = [],
  channels = [],
  categories = [],
  onOpenAddModal,
  onEditPlaylist,
  onDeletePlaylist
}) => {
  const safePlaylists = Array.isArray(playlists) ? playlists : [];
  const safeChannels = Array.isArray(channels) ? channels : [];

  const channelMap = new Map<string, Channel>();
  safeChannels.forEach(c => {
    if (c && c.id) channelMap.set(c.id, c);
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FolderCheck className="w-5 h-5 text-purple-400" />
            الباقات وقوائم التشغيل (Playlists & Packages)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            إنشاء باقات مخصصة من القنوات لتخصيص محتوى المشتركين بناءً على خطط الاشتراكات
          </p>
        </div>

        <button
          onClick={onOpenAddModal}
          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إنشاء باقة جديدة</span>
        </button>
      </div>

      {/* Playlists Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {safePlaylists.map((pl) => {
          const channelIds = Array.isArray(pl.channel_ids) ? pl.channel_ids : [];
          const plChannels = channelIds.map(id => channelMap.get(id)).filter(Boolean) as Channel[];
          const onlineCount = plChannels.filter(c => c && c.status === 'ONLINE').length;

          return (
            <div
              key={pl.id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                      <FolderCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-sm">{pl.name}</h3>
                      <p className="text-xs text-slate-400 line-clamp-1">{pl.description || 'باقة قنوات مخصصة'}</p>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    نشطة
                  </span>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 mb-4 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">إجمالي القنوات</span>
                    <span className="font-bold text-white">{pl.channel_ids.length} قنوات</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">القنوات النشطة</span>
                    <span className="font-bold text-emerald-400">{onlineCount} أونلاين</span>
                  </div>
                </div>

                {/* Channel Thumbnails List */}
                <div className="space-y-1.5 mb-4">
                  <span className="text-[11px] font-semibold text-slate-400 block">عينة من قنوات الباقة:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {plChannels.slice(0, 5).map(ch => (
                      <span
                        key={ch.id}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300 font-medium"
                      >
                        <img src={ch.logo_url} alt="" referrerPolicy="no-referrer" className="w-3.5 h-3.5 rounded-sm object-cover" />
                        <span className="truncate max-w-[110px]">{ch.name}</span>
                      </span>
                    ))}
                    {plChannels.length > 5 && (
                      <span className="px-2 py-1 rounded-lg bg-slate-800 text-[11px] text-slate-400 font-mono">
                        +{plChannels.length - 5} المزيد
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-mono">ID: {pl.id}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onEditPlaylist(pl)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                    title="تعديل الباقة"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeletePlaylist(pl.id)}
                    className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                    title="حذف الباقة"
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
