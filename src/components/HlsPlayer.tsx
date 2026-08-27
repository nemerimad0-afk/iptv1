import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize,
  RefreshCw, 
  AlertTriangle, 
  Radio, 
  ShieldCheck, 
  ExternalLink,
  Sliders,
  Tv
} from 'lucide-react';
import { Channel } from '../types';

interface HlsPlayerProps {
  channel: Channel | null;
  className?: string;
  autoPlay?: boolean;
  aspectRatio?: '16/9' | '4/3' | 'fill' | 'auto';
  onPreviousChannel?: () => void;
  onNextChannel?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
}

export const HlsPlayer: React.FC<HlsPlayerProps> = ({
  channel,
  className = '',
  autoPlay = true,
  aspectRatio = '16/9',
  onPreviousChannel,
  onNextChannel,
  hasPrevious = false,
  hasNext = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [needsUserUnmute, setNeedsUserUnmute] = useState(false);
  const [usingProxy, setUsingProxy] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState<number>(-1); // -1 is Auto
  const [availableLevels, setAvailableLevels] = useState<{ id: number; height: number; bitrate: number; name: string }[]>([]);
  const [streamStats, setStreamStats] = useState<{ resolution?: string; bitrate?: number; buffer?: number }>({});
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<number | null>(null);

  // Auto-hide controls on inactivity
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      window.clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = window.setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3500);
  };

  const loadStream = useCallback((url: string, forceProxy = false) => {
    const video = videoRef.current;
    if (!video || !url) return;

    setIsLoading(true);
    setError(null);
    setErrorDetails(null);
    setNeedsUserUnmute(false);

    // Destroy existing HLS instance
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch (e) {}
      hlsRef.current = null;
    }

    const isMp4 = url.toLowerCase().includes('.mp4');
    let targetUrl = url;

    if (forceProxy || usingProxy) {
      targetUrl = `/api/stream-proxy?url=${encodeURIComponent(url)}`;
      setUsingProxy(true);
    }

    // Direct MP4 handling
    if (isMp4) {
      video.src = targetUrl;
      video.load();
      if (autoPlay) {
        video.play().then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        }).catch(() => {
          // Autoplay policy muted fallback
          video.muted = true;
          setIsMuted(true);
          setNeedsUserUnmute(true);
          video.play().then(() => {
            setIsPlaying(true);
            setIsLoading(false);
          }).catch(() => {
            setIsPlaying(false);
            setIsLoading(false);
          });
        });
      } else {
        setIsLoading(false);
      }
      return;
    }

    // HLS.js Support
    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        manifestLoadingTimeOut: 12000,
        manifestLoadingMaxRetry: 3,
        manifestLoadingRetryDelay: 1000,
        levelLoadingTimeOut: 10000,
        fragLoadingTimeOut: 12000,
      });

      hlsRef.current = hls;
      hls.loadSource(targetUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setIsLoading(false);
        setError(null);
        
        // Extract quality levels
        if (data.levels && data.levels.length > 0) {
          const levels = data.levels.map((lvl, index) => ({
            id: index,
            height: lvl.height || 720,
            bitrate: Math.round(lvl.bitrate / 1000),
            name: lvl.height ? `${lvl.height}p` : `الجودة ${index + 1}`
          }));
          setAvailableLevels(levels);
        }

        if (autoPlay) {
          video.play().then(() => {
            setIsPlaying(true);
          }).catch((err) => {
            console.log('Autoplay unmuted blocked, falling back to muted:', err);
            video.muted = true;
            setIsMuted(true);
            setNeedsUserUnmute(true);
            video.play().then(() => {
              setIsPlaying(true);
            }).catch(() => {
              setIsPlaying(false);
            });
          });
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        const lvl = hls.levels[data.level];
        if (lvl) {
          setStreamStats(prev => ({
            ...prev,
            resolution: lvl.width && lvl.height ? `${lvl.width}x${lvl.height}` : undefined,
            bitrate: Math.round(lvl.bitrate / 1000)
          }));
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        console.warn('[HlsPlayer Warning/Error]:', data.type, data.details, data.fatal);

        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              // If failed on direct URL (e.g. CORS manifestLoadError), auto-switch to proxy!
              if (!targetUrl.startsWith('/api/stream-proxy') && !forceProxy) {
                console.log('[HlsPlayer] Direct stream failed with manifest error. Auto-retrying via CORS Proxy...');
                setUsingProxy(true);
                loadStream(url, true);
                return;
              }
              
              setError('تعذر تحميل بيانات البث المباشر (Manifest Load Error)');
              setErrorDetails('السيرفر المصدر لم يستجب أو الرابط غير متاح مؤقتاً.');
              setIsLoading(false);
              break;

            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log('[HlsPlayer] Media error encountered, recovering...');
              hls.recoverMediaError();
              break;

            default:
              if (!targetUrl.startsWith('/api/stream-proxy') && !forceProxy) {
                setUsingProxy(true);
                loadStream(url, true);
                return;
              }
              setError('فشل في تشغيل تدفق الفيديو');
              setErrorDetails(data.details || 'حدث خطأ أثناء فك تشفير البث.');
              setIsLoading(false);
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native Apple Safari HLS support
      video.src = targetUrl;
      video.addEventListener('loadedmetadata', () => {
        setIsLoading(false);
        if (autoPlay) {
          video.play().then(() => setIsPlaying(true)).catch(() => {
            video.muted = true;
            setIsMuted(true);
            setNeedsUserUnmute(true);
            video.play().then(() => setIsPlaying(true));
          });
        }
      });
      video.addEventListener('error', () => {
        if (!targetUrl.startsWith('/api/stream-proxy') && !forceProxy) {
          setUsingProxy(true);
          loadStream(url, true);
          return;
        }
        setError('تعذر تشغيل هذا الرابط في المتصفح');
        setErrorDetails('تأكد من صحة الرابط أو استخدم مشغل خارجي مثل VLC');
        setIsLoading(false);
      });
    } else {
      setError('متصفحك لا يدعم تشغيل بثوث HLS المباشرة');
      setIsLoading(false);
    }
  }, [autoPlay, usingProxy]);

  // Handle Channel Change
  useEffect(() => {
    if (!channel || !channel.stream_url) {
      setError(null);
      setIsLoading(false);
      return;
    }

    setUsingProxy(false);
    loadStream(channel.stream_url, false);

    return () => {
      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch (e) {}
        hlsRef.current = null;
      }
    };
  }, [channel?.id, channel?.stream_url]);

  // Fullscreen Listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const togglePlay = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    const nextMute = !isMuted;
    video.muted = nextMute;
    setIsMuted(nextMute);
    setNeedsUserUnmute(false);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    const video = videoRef.current;
    if (!video) return;

    video.volume = val;
    setVolume(val);
    if (val === 0) {
      video.muted = true;
      setIsMuted(true);
    } else if (isMuted) {
      video.muted = false;
      setIsMuted(false);
    }
    setNeedsUserUnmute(false);
  };

  const handleQualityChange = (levelId: number) => {
    setSelectedQuality(levelId);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelId;
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleReload = (forceProxyRetry = false) => {
    if (!channel) return;
    if (forceProxyRetry) {
      setUsingProxy(true);
      loadStream(channel.stream_url, true);
    } else {
      loadStream(channel.stream_url, usingProxy);
    }
  };

  const unmuteAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (video) {
      video.muted = false;
      video.volume = 1;
      setIsMuted(false);
      setVolume(1);
      setNeedsUserUnmute(false);
    }
  };

  if (!channel) {
    return (
      <div className={`w-full aspect-video rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center p-6 text-center text-slate-500 ${className}`}>
        <Tv className="w-12 h-12 mb-3 opacity-20 text-slate-400" />
        <p className="text-sm font-semibold text-slate-400">يرجى اختيار قناة لبدء البث</p>
        <p className="text-xs text-slate-600 mt-1">تصفح القنوات من القائمة الجانبية أو ابحث بالاسم</p>
      </div>
    );
  }

  const getAspectClass = () => {
    if (aspectRatio === '16/9') return 'aspect-video';
    if (aspectRatio === '4/3') return 'aspect-4/3';
    if (aspectRatio === 'fill') return 'h-full w-full';
    return 'aspect-video';
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className={`relative w-full ${getAspectClass()} bg-black rounded-2xl overflow-hidden shadow-2xl border border-slate-800 group select-none ${className}`}
      dir="ltr"
    >
      {/* Native HTML5 Video Element */}
      <video
        ref={videoRef}
        playsInline
        className="w-full h-full object-contain cursor-pointer"
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => setIsLoading(false)}
      />

      {/* Unmute Floating Banner for Autoplay */}
      {needsUserUnmute && (
        <button
          onClick={unmuteAudio}
          className="absolute top-4 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-cyan-600/90 hover:bg-cyan-500 text-white text-xs font-bold shadow-2xl backdrop-blur-md flex items-center gap-2 border border-cyan-400/50 animate-bounce cursor-pointer"
        >
          <VolumeX className="w-4 h-4" />
          <span>انقر هنا لتشغيل الصوت 🔊</span>
        </button>
      )}

      {/* Loading Overlay */}
      {isLoading && !error && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white z-20 pointer-events-none">
          <RefreshCw className="w-10 h-10 animate-spin text-cyan-400 mb-3" />
          <p className="text-xs font-bold text-slate-200">جارِ فتح ومزامنة تدفق البث...</p>
          <p className="text-[10px] text-slate-400 font-mono mt-1">
            {usingProxy ? 'الاتصال عبر السيرفر الوسيط (Proxy Mode)' : 'الاتصال المباشر (Direct Stream)'}
          </p>
        </div>
      )}

      {/* Error Fallback Screen */}
      {error && (
        <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center text-white z-30" dir="rtl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mb-3 border border-rose-500/30">
            <AlertTriangle className="w-7 h-7" />
          </div>
          
          <h3 className="text-base font-bold text-white mb-1">تعذر تشغيل بث القناة</h3>
          <p className="text-xs text-rose-300 max-w-md mb-2">{error}</p>
          {errorDetails && <p className="text-[11px] text-slate-400 max-w-sm mb-4">{errorDetails}</p>}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {!usingProxy ? (
              <button
                onClick={() => handleReload(true)}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-cyan-600/30 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>إعادة المحاولة عبر البروكسي (Fix CORS Proxy)</span>
              </button>
            ) : (
              <button
                onClick={() => handleReload(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition flex items-center gap-2 border border-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>إعادة تحميل البث المباشر</span>
              </button>
            )}

            <a
              href={channel.stream_url}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition flex items-center gap-1.5 border border-slate-800"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              <span>فتح الرابط الأصلي</span>
            </a>
          </div>

          <div className="mt-4 text-[10px] text-slate-500 font-mono max-w-md truncate bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800" dir="ltr">
            {channel.stream_url}
          </div>
        </div>
      )}

      {/* Top Overlay Badge */}
      <div className={`absolute top-3 inset-x-3 flex items-center justify-between z-20 transition-opacity duration-300 pointer-events-none ${showControls ? 'opacity-100' : 'opacity-0'}`}>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-950/80 backdrop-blur-md text-emerald-400 border border-emerald-500/30 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            LIVE
          </span>
          
          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-950/80 backdrop-blur-md text-cyan-300 border border-slate-700 shadow-lg">
            {streamStats.resolution || channel.resolution || '1080p'}
          </span>

          {usingProxy && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-950/80 backdrop-blur-md text-indigo-300 border border-indigo-700 shadow-lg">
              Proxy Mode
            </span>
          )}
        </div>

        <div className="text-xs font-bold text-white bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-lg border border-slate-800 shadow-lg">
          {channel.name}
        </div>
      </div>

      {/* Custom Bottom Video Controls Bar */}
      <div 
        className={`absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-3 sm:p-4 flex items-center justify-between text-white z-20 transition-opacity duration-300 ${
          showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Controls: Play/Pause, Navigation, Volume */}
        <div className="flex items-center gap-2 sm:gap-3">
          {hasPrevious && (
            <button
              onClick={onPreviousChannel}
              className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer border border-slate-700"
              title="القناة السابقة"
            >
              ⏮️
            </button>
          )}

          <button
            onClick={togglePlay}
            className="p-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white transition cursor-pointer shadow-md shadow-cyan-600/30 flex items-center justify-center"
            title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          {hasNext && (
            <button
              onClick={onNextChannel}
              className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer border border-slate-700"
              title="القناة التالية"
            >
              ⏭️
            </button>
          )}

          {/* Volume Control */}
          <div className="flex items-center gap-1.5 group/vol">
            <button
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
              title={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-16 sm:w-20 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>
        </div>

        {/* Right Controls: Quality, Reload, Proxy Toggle, Fullscreen */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Quality Switcher */}
          {availableLevels.length > 1 && (
            <div className="relative">
              <select
                value={selectedQuality}
                onChange={(e) => handleQualityChange(Number(e.target.value))}
                className="bg-slate-900/90 text-[11px] font-mono text-cyan-300 border border-slate-700 rounded-lg px-2 py-1 focus:outline-hidden cursor-pointer"
              >
                <option value={-1}>Auto (تلقائي)</option>
                {availableLevels.map(lvl => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.name} ({lvl.bitrate}k)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Reload Stream Button */}
          <button
            onClick={() => handleReload(false)}
            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer border border-slate-800"
            title="إعادة مزامنة البث"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          {/* Proxy Mode Toggle Button */}
          <button
            onClick={() => handleReload(!usingProxy)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer border flex items-center gap-1 ${
              usingProxy
                ? 'bg-indigo-600/90 text-white border-indigo-400'
                : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border-slate-800'
            }`}
            title="التبديل بين الاتصال المباشر والوسيط لتجاوز قيود CORS"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">بروكسي</span>
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer border border-slate-800"
            title={isFullscreen ? 'تصغير الشاشة' : 'ملء الشاشة'}
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
