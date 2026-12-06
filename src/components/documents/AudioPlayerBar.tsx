import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, X, Volume2, FileText, Gauge, ExternalLink } from 'lucide-react';
import { DocumentTopic } from '../../types';
import { isSafeHttpsUrl } from '../../utils/urlSecurity';

interface AudioPlayerBarProps {
  currentTrack: DocumentTopic | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPlayingChange: (playing: boolean) => void;
  onClose: () => void;
}

const formatTime = (sec: number): string => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentTrack,
  isPlaying,
  onTogglePlay,
  onPlayingChange,
  onClose
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    setAudioError(null);
    setCurrentTime(0);
    setDuration(currentTrack.audioDurationSec || 0);
    audio.src = currentTrack.audioUrl || '';
    audio.playbackRate = playbackRate;

    if (isPlaying) {
      audio.play().catch(() => {
        onPlayingChange(false);
      });
    }
  }, [currentTrack?.id]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (isPlaying) {
      audio.play().catch(() => {
        onPlayingChange(false);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack]);

  const handleCycleSpeed = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    setPlaybackRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  };

  if (!currentTrack) return null;

  return (
    <aside
      aria-label="Reproductor de audio"
      className="fixed bottom-[60px] lg:bottom-0 left-0 right-0 z-40 bg-[#fbfcfa]/96 backdrop-blur-xl border-t border-[#d2daca] shadow-[0_-6px_25px_-5px_rgba(25,39,34,0.12)] px-3 sm:px-6 lg:px-12 py-2.5 animate-slide-up"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => onPlayingChange(false)}
        onError={() => {
          setAudioError('No se pudo reproducir el audio.');
          onPlayingChange(false);
        }}
      />

      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        {/* Info y controles principales */}
        <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0 sm:w-64 lg:w-72 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pausar audio' : 'Reproducir audio'}
              className="w-11 h-11 rounded-full bg-sage-800 hover:bg-sage-900 text-white flex items-center justify-center shadow-sm flex-shrink-0 transition-transform active:scale-95"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-sage-700 flex-shrink-0" />
                <span className="text-[11px] uppercase tracking-wider font-semibold text-sage-800 truncate">
                  {currentTrack.category || 'Audio'}
                </span>
              </div>
              <p className="font-serif text-sm font-bold text-[#192722] truncate">
                {currentTrack.title}
              </p>
              {audioError && (
                <p className="text-xs text-rose-700 font-medium">{audioError}</p>
              )}
            </div>
          </div>

          {/* Botones móviles de velocidad y cerrar */}
          <div className="flex sm:hidden items-center gap-1 flex-shrink-0">
            <button
              type="button"
              onClick={handleCycleSpeed}
              aria-label={`Velocidad ${playbackRate}x`}
              className="min-w-[44px] min-h-[44px] px-2 rounded-lg bg-[#edf2ea] border border-[#d2daca] text-xs font-mono font-bold text-[#192722]"
            >
              {playbackRate}x
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar reproductor de audio"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-[#edf2ea] border border-[#d2daca] text-[#475a52]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="flex-1 flex items-center gap-2.5 min-w-0">
          <span className="text-xs font-mono text-[#475a52] w-10 text-right flex-shrink-0">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={Math.min(currentTime, duration || 100)}
            onChange={handleSeek}
            aria-label="Posición de reproducción del audio"
            className="flex-1 h-2 bg-[#d2daca] rounded-lg appearance-none cursor-pointer accent-sage-800"
          />
          <span className="text-xs font-mono text-[#475a52] w-10 flex-shrink-0">
            {formatTime(duration)}
          </span>
        </div>

        {/* Controles desktop derecha */}
        <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label={`Cambiar velocidad de reproducción (actual ${playbackRate}x)`}
            title="Velocidad de reproducción"
            className="min-h-[40px] px-2.5 rounded-lg bg-[#edf2ea] hover:bg-sage-200/80 border border-[#d2daca] text-xs font-mono font-bold text-[#192722] flex items-center gap-1 transition-colors"
          >
            <Gauge className="w-3.5 h-3.5 text-sage-700" />
            <span>{playbackRate}x</span>
          </button>

          {isSafeHttpsUrl(currentTrack.pdfUrl) && (
            <a
              href={currentTrack.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3 rounded-lg bg-[#edf2ea] hover:bg-sage-200/80 border border-[#d2daca] text-xs font-semibold text-[#192722] flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-sage-700" />
              <span>Ver PDF</span>
              <ExternalLink className="w-3 h-3 text-sage-700" />
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reproductor de audio"
            title="Cerrar reproductor"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#edf2ea] hover:bg-rose-50 border border-[#d2daca] text-[#475a52] hover:text-rose-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
