import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { X, Play, Pause, Volume2, VolumeX, Maximize, AlertTriangle, CheckCircle, Radio, Activity, RefreshCw } from 'lucide-react';
import { Channel } from '../types';

interface VideoPlayerModalProps {
  channel: Channel | null;
  isOpen: boolean;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ channel, isOpen, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playerStats, setPlayerStats] = useState<{ resolution?: string; bitrate?: number; bufferLength?: number }>({});

  useEffect(() => {
    if (!isOpen || !channel) return;

    setError(null);
    setLoading(true);
    const video = videoRef.current;
    if (!video) return;

    // Clean up previous instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const streamUrl = channel.stream_url;

    if (Hls.isSupported() && (streamUrl.includes('.m3u8') || channel.stream_type === 'HLS' || channel.stream_type === 'M3U8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        manifestLoadingTimeOut: 10000,
      });

      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        video.play().catch(() => setIsPlaying(false));
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        const level = hls.levels[data.level];
        if (level) {
          setPlayerStats({
            resolution: `${level.width}x${level.height}`,
            bitrate: Math.round(level.bitrate / 1000),
          });
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              // If direct fetch fails due to CORS, try stream proxy
              if (!streamUrl.startsWith('/api/stream-proxy')) {
                const proxyUrl = `/api/stream-proxy?url=${encodeURIComponent(streamUrl)}`;
                hls.loadSource(proxyUrl);
                hls.startLoad();
                return;
              }
              setError('تعذر تحميل البث: خطأ في الشبكة أو اتصال غير متاح (Network Error)');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              setError('خطأ في فك تشفير وسائط البث (Media Error)');
              hls.recoverMediaError();
              break;
            default:
              setError('فشل تشغيل البث المباشر (Stream Load Failure)');
              hls.destroy();
              break;
          }
          setLoading(false);
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native Safari HLS
      video.src = streamUrl;
      video.addEventListener('loadedmetadata', () => {
        setLoading(false);
        video.play().catch(() => setIsPlaying(false));
      });
      video.addEventListener('error', () => {
        setError('تعذر تشغيل مصدر البث في هذا المتصفح');
        setLoading(false);
      });
    } else {
      // Direct MP4 or HTTP stream
      video.src = streamUrl;
      video.addEventListener('canplay', () => {
        setLoading(false);
        video.play().catch(() => setIsPlaying(false));
      });
      video.addEventListener('error', () => {
        setError('تعذر تشغيل مصدر البث (Direct Stream Error)');
        setLoading(false);
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [isOpen, channel]);

  if (!isOpen || !channel) return null;

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        videoRef.current.requestFullscreen();
      }
    }
  };

  return (
    <div id="video-player-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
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
                <h3 className="text-lg font-bold text-white tracking-wide">{channel.name}</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Radio className="w-3 h-3 animate-pulse" />
                  بث تجريبي مباشر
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
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Canvas */}
        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            playsInline
            className="w-full h-full object-contain"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />

          {/* Loading Spinner */}
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xs text-white">
              <RefreshCw className="w-10 h-10 animate-spin text-emerald-500 mb-3" />
              <p className="text-sm font-medium text-slate-300">جارِ مزامنة وقراءة تدفق البث (Buffering Stream)...</p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center">
              <div className="p-3 bg-rose-500/20 text-rose-400 rounded-full mb-3 border border-rose-500/30">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-white mb-1">تعذر تشغيل البث</h4>
              <p className="text-xs text-rose-300 max-w-md mb-4">{error}</p>
              <div className="text-xs text-slate-400 font-mono bg-slate-900 p-2.5 rounded-lg max-w-lg truncate border border-slate-800">
                {channel.stream_url}
              </div>
            </div>
          )}

          {/* Controls Bar Overlay */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 flex items-center justify-between text-white opacity-95 hover:opacity-100 transition">
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>

              <button
                onClick={toggleMute}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>

              {playerStats.resolution && (
                <span className="text-xs font-mono px-2 py-1 bg-slate-800/80 rounded border border-slate-700 text-slate-300">
                  {playerStats.resolution} ({playerStats.bitrate} kbps)
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                HLS Live Buffer
              </span>

              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              >
                <Maximize className="w-5 h-5" />
              </button>
            </div>
          </div>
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

          <div className="text-slate-500 truncate max-w-md font-mono">
            {channel.stream_url}
          </div>
        </div>
      </div>
    </div>
  );
};
