import { useCallback, useEffect, useRef, useState } from 'react';
import { ANNIVERSARY_CONFIG } from './config/anniversary';
import { AmbientLayer } from './components/AmbientLayer';
import { MusicToggle } from './components/MusicToggle';
import { IntroScreen } from './components/IntroScreen';
import { ArrowGameScreen } from './components/ArrowGameScreen';
import { MemoryGameScreen } from './components/MemoryGameScreen';
import { PuzzleGameScreen } from './components/PuzzleGameScreen';
import { LetterScreen } from './components/LetterScreen';
import { musicBoxFallback } from './utils/audio';

type ScreenStep = 'intro' | 'arrow' | 'memory' | 'puzzle' | 'letter';

export default function App() {
  const [screen, setScreen] = useState<ScreenStep>('intro');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usingFallbackRef = useRef(false);
  const userStartedRef = useRef(false);

  // Inisialisasi elemen audio lagu.mp3 (tanpa crash jika file tidak ada)
  useEffect(() => {
    const audio = new Audio(ANNIVERSARY_CONFIG.laguUrl);
    audio.loop = true;
    audio.preload = 'metadata';
    audio.volume = 0.65;

    const handleAudioError = () => {
      usingFallbackRef.current = true;
    };
    const handleCanPlay = () => {
      usingFallbackRef.current = false;
    };

    audio.addEventListener('error', handleAudioError);
    audio.addEventListener('canplaythrough', handleCanPlay);
    audioRef.current = audio;

    return () => {
      audio.removeEventListener('error', handleAudioError);
      audio.removeEventListener('canplaythrough', handleCanPlay);
      audio.pause();
      audioRef.current = null;
      musicBoxFallback.stop();
    };
  }, []);

  const startMusic = useCallback(async () => {
    userStartedRef.current = true;
    const audio = audioRef.current;

    if (audio && !usingFallbackRef.current) {
      try {
        await audio.play();
        musicBoxFallback.stop();
        setIsMusicPlaying(true);
        return;
      } catch {
        usingFallbackRef.current = true;
      }
    }

    // Jika lagu.mp3 belum ada atau gagal diputar, gunakan kotak musik lembut pengganti
    musicBoxFallback.start();
    setIsMusicPlaying(true);
  }, []);

  const stopMusic = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    musicBoxFallback.stop();
    setIsMusicPlaying(false);
  }, []);

  const handleToggleMusic = useCallback(() => {
    if (isMusicPlaying) {
      stopMusic();
    } else {
      void startMusic();
    }
  }, [isMusicPlaying, startMusic, stopMusic]);

  const goToScreen = useCallback((next: ScreenStep) => {
    setIsTransitioning(true);
    window.setTimeout(() => {
      setScreen(next);
      setIsTransitioning(false);
    }, 280);
  }, []);

  const handleStartAdventure = useCallback(() => {
    if (!userStartedRef.current) {
      void startMusic();
    }
    goToScreen('arrow');
  }, [goToScreen, startMusic]);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#EEEBDD] text-[#3E4C6D]">
      {/* Partikel lembut, not musik, dan hujan hati di layar surat */}
      <AmbientLayer heartRain={screen === 'letter'} />

      {/* Kontainer transisi fade antar layar */}
      <div
        className={`relative z-10 mx-auto w-full max-w-[460px] transition-opacity duration-300 ease-out ${
          isTransitioning ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {screen === 'intro' && (
          <IntroScreen
            lamaHubungan={ANNIVERSARY_CONFIG.lamaHubungan}
            onStart={handleStartAdventure}
          />
        )}

        {screen === 'arrow' && (
          <ArrowGameScreen onComplete={() => goToScreen('memory')} />
        )}

        {screen === 'memory' && (
          <MemoryGameScreen onComplete={() => goToScreen('puzzle')} />
        )}

        {screen === 'puzzle' && (
          <PuzzleGameScreen
            fotoUrl={ANNIVERSARY_CONFIG.fotoPuzzle}
            onComplete={() => goToScreen('letter')}
          />
        )}

        {screen === 'letter' && (
          <LetterScreen
            namaPasangan={ANNIVERSARY_CONFIG.namaPasangan}
            namaSaya={ANNIVERSARY_CONFIG.namaSaya}
            isiSurat={ANNIVERSARY_CONFIG.isiSurat}
          />
        )}
      </div>

      {/* Tombol musik on/off di pojok kanan bawah */}
      <MusicToggle isPlaying={isMusicPlaying} onToggle={handleToggleMusic} />
    </main>
  );
}
