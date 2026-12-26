import { Music, VolumeX } from 'lucide-react';

interface MusicToggleProps {
  isPlaying: boolean;
  onToggle: () => void;
}

export function MusicToggle({ isPlaying, onToggle }: MusicToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPlaying ? 'Matikan musik' : 'Nyalakan musik'}
      title={isPlaying ? 'Matikan musik' : 'Nyalakan musik'}
      className="fixed bottom-5 right-5 z-50 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#3E4C6D]/80 bg-[#FAF8F1]/95 text-[#3E4C6D] shadow-md backdrop-blur-sm transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3E4C6D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEEBDD]"
    >
      {isPlaying ? (
        <span className="animate-gentle-spin flex items-center justify-center">
          <Music className="h-5 w-5" strokeWidth={2.2} />
        </span>
      ) : (
        <VolumeX className="h-5 w-5 opacity-80" strokeWidth={2.2} />
      )}
    </button>
  );
}
