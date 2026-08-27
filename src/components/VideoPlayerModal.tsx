import React from 'react';
import { X, CheckCircle, Activity } from 'lucide-react';
import { Channel } from '../types';
import { HlsPlayer } from './HlsPlayer';

interface VideoPlayerModalProps {
  channel: Channel | null;
  isOpen: boolean;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ channel, isOpen, onClose }) => {
  if (!isOpen || !channel) return null;

  return (
    <div id="video-player-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4" dir="rtl">
      <div id="video-player-modal-content" className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-800/80 border-b border-slate-700/70">
          <div className="flex items-center gap-3">
            {channel.logo_url && (
              <img
                src={channel.logo_url}
                alt={channel.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover bg-slate-950 border border-slate-700 p-0.5"
              />
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">{channel.name}</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  معاينة البث المباشر
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {channel.stream_type} • {channel.resolution} • {channel.country}
              </p>
            </div>
          </div>

          <button
            id="close-player-btn"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Canvas via HlsPlayer */}
        <div className="relative bg-black">
          <HlsPlayer
            channel={channel}
            aspectRatio="16/9"
            autoPlay={true}
          />
        </div>

        {/* Footer Details */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-slate-300">
              <Activity className="w-4 h-4 text-cyan-400" />
              زمن الاستجابة: <strong className="text-white">{channel.response_time_ms || 120}ms</strong>
            </span>
            <span className="flex items-center gap-1 text-slate-300">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              نسبة الجاهزية: <strong className="text-white">{channel.uptime_percentage || 100}%</strong>
            </span>
          </div>

          <div className="text-slate-500 truncate max-w-md font-mono" dir="ltr">
            {channel.stream_url}
          </div>
        </div>
      </div>
    </div>
  );
};

