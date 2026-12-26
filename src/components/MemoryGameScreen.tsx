import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Flower2,
  Gift,
  Heart,
  KeyRound,
  Moon,
  Star,
} from 'lucide-react';
import { ConfettiBurst, type ConfettiPiece } from './ConfettiBurst';
import { playCompleteSound, playFlipSound, playMatchSound } from '../utils/audio';

interface MemoryGameScreenProps {
  onComplete: () => void;
}

type CardKind =
  | 'hadiah'
  | 'bulan'
  | 'kunci'
  | 'kamera'
  | 'hati'
  | 'bintang'
  | 'bunga'
  | 'cincin';

interface CardItem {
  id: number;
  kind: CardKind;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const CARD_DEFS: Array<{ kind: CardKind; label: string }> = [
  { kind: 'hadiah', label: 'Hadiah' },
  { kind: 'bulan', label: 'Bulan' },
  { kind: 'kunci', label: 'Kunci' },
  { kind: 'kamera', label: 'Kamera' },
  { kind: 'hati', label: 'Hati' },
  { kind: 'bintang', label: 'Bintang' },
  { kind: 'bunga', label: 'Bunga' },
  { kind: 'cincin', label: 'Cincin' },
];

const INITIAL_TIME = 60;

function shuffleCards(): CardItem[] {
  const deck: CardItem[] = [];
  let id = 1;
  for (const def of CARD_DEFS) {
    deck.push({ id: id++, kind: def.kind, label: def.label, flipped: false, matched: false });
    deck.push({ id: id++, kind: def.kind, label: def.label, flipped: false, matched: false });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function CardIcon({ kind }: { kind: CardKind }) {
  const cls = 'h-8 w-8 sm:h-9 sm:w-9 text-[#3E4C6D]';
  switch (kind) {
    case 'hadiah':
      return <Gift className={cls} strokeWidth={2.1} />;
    case 'bulan':
      return <Moon className={cls} strokeWidth={2.1} fill="currentColor" />;
    case 'kunci':
      return <KeyRound className={cls} strokeWidth={2.2} />;
    case 'kamera':
      return <Camera className={cls} strokeWidth={2.1} />;
    case 'hati':
      return <Heart className={cls} strokeWidth={2} fill="currentColor" />;
    case 'bintang':
      return <Star className={cls} strokeWidth={2} fill="currentColor" />;
    case 'bunga':
      return <Flower2 className={cls} strokeWidth={2.1} />;
    case 'cincin':
      return (
        <svg
          viewBox="0 0 36 36"
          className={cls}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M13 10.5L18 5.5L23 10.5L18 14L13 10.5Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle
            cx="18"
            cy="21.5"
            r="9.2"
            stroke="currentColor"
            strokeWidth="2.8"
          />
          <path
            d="M13.8 18.2C14.7 16.9 16.2 16 18 16"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
      );
  }
}

export function MemoryGameScreen({ onComplete }: MemoryGameScreenProps) {
  const [cards, setCards] = useState<CardItem[]>(() => shuffleCards());
  const [timeLeft, setTimeLeft] = useState(INITIAL_TIME);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  const selectedIdsRef = useRef<number[]>([]);
  const mismatchTimerRef = useRef<number | null>(null);
  const nextConfettiIdRef = useRef(1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const spawnConfetti = useCallback((count = 16) => {
    const el = containerRef.current;
    const width = el ? el.clientWidth : 360;
    const height = el ? el.clientHeight : 640;
    const cx = width / 2;
    const cy = height * 0.42;
    const palette = ['#8A9BC0', '#3E4C6D', '#B4C0D8', '#FAF8F1', '#6E82AD'];
    const baseId = nextConfettiIdRef.current++;
    const pieces: ConfettiPiece[] = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = 48 + Math.random() * 115;
      return {
        id: baseId * 100 + i,
        x: cx,
        y: cy,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 18,
        rot: (Math.random() - 0.5) * 320,
        color: palette[i % palette.length],
        size: 5 + Math.random() * 6,
        isHeart: i % 5 === 0,
      };
    });
    setConfetti((prev) => [...prev.slice(-40), ...pieces]);
    const ids = new Set(pieces.map((p) => p.id));
    window.setTimeout(() => {
      setConfetti((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 900);
  }, []);

  // Hitung mundur timer 60 detik
  useEffect(() => {
    if (gameOver || showComplete) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameOver, showComplete]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
      }
    };
  }, []);

  const handleRestart = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    selectedIdsRef.current = [];
    setCards(shuffleCards());
    setTimeLeft(INITIAL_TIME);
    setMatchedPairs(0);
    setIsLocked(false);
    setGameOver(false);
    setShowComplete(false);
  };

  const handleCardPress = (cardId: number) => {
    if (isLocked || gameOver || showComplete) return;
    const target = cards.find((c) => c.id === cardId);
    if (!target || target.flipped || target.matched) return;
    if (selectedIdsRef.current.includes(cardId)) return;

    playFlipSound();
    const updatedSelected = [...selectedIdsRef.current, cardId];
    selectedIdsRef.current = updatedSelected;

    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, flipped: true } : c))
    );

    if (updatedSelected.length === 2) {
      const [firstId, secondId] = updatedSelected;
      const firstCard = cards.find((c) => c.id === firstId);
      const secondCard = cards.find((c) => c.id === secondId);

      if (firstCard && secondCard && firstCard.kind === secondCard.kind) {
        // Cocok!
        playMatchSound();
        spawnConfetti(14);
        selectedIdsRef.current = [];
        setCards((prev) =>
          prev.map((c) =>
            c.id === firstId || c.id === secondId
              ? { ...c, flipped: true, matched: true }
              : c
          )
        );
        setMatchedPairs((prev) => {
          const next = prev + 1;
          if (next === CARD_DEFS.length) {
            playCompleteSound();
            spawnConfetti(28);
            window.setTimeout(() => {
              setShowComplete(true);
            }, 460);
          }
          return next;
        });
      } else {
        // Belum cocok, balik kembali
        setIsLocked(true);
        mismatchTimerRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, flipped: false }
                : c
            )
          );
          selectedIdsRef.current = [];
          setIsLocked(false);
          mismatchTimerRef.current = null;
        }, 680);
      }
    }
  };

  return (
    <section
      ref={containerRef}
      className="animate-screen-in relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-8 select-none touch-none"
    >
      <ConfettiBurst pieces={confetti} />

      {/* Penghitung atas */}
      <div className="mb-8 flex items-center gap-2 rounded-2xl border border-[#3E4C6D]/12 bg-[#FAF8F1]/95 px-5 py-2.5 shadow-[0_6px_20px_rgba(62,76,109,0.12)]">
        <span aria-hidden="true" className="text-sm">
          ⏳
        </span>
        <span className="text-[14px] font-semibold tracking-tight text-[#3E4C6D] tabular-nums whitespace-nowrap">
          Waktu: {timeLeft}s | Cocok: {matchedPairs} / {CARD_DEFS.length}
        </span>
      </div>

      {/* Grid 4x4 */}
      <div className="grid w-full max-w-[356px] grid-cols-4 gap-2.5 sm:gap-3">
        {cards.map((card) => {
          const isRevealed = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardPress(card.id)}
              aria-label={isRevealed ? card.label : 'Kartu tertutup'}
              disabled={card.matched || gameOver || showComplete}
              className="card-scene aspect-square w-full min-h-[68px] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3E4C6D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEEBDD]"
            >
              <div className={`card-inner ${isRevealed ? 'is-flipped' : ''}`}>
                {/* Sisi tertutup */}
                <div className="card-face flex items-center justify-center rounded-xl border border-[#8A9BC0]/25 bg-[#FAF8F1] shadow-[0_4px_12px_rgba(62,76,109,0.08)] transition-transform duration-150 active:scale-95">
                  <svg
                    viewBox="0 0 36 36"
                    className="h-8 w-8 text-[#8A9BC0]"
                    fill="none"
                    aria-hidden="true"
                  >
                    <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                      <line x1="18" y1="6" x2="18" y2="30" />
                      <line x1="6" y1="18" x2="30" y2="18" />
                      <line x1="9.5" y1="9.5" x2="26.5" y2="26.5" />
                      <line x1="26.5" y1="9.5" x2="9.5" y2="26.5" />
                    </g>
                    <circle cx="18" cy="18" r="3" fill="#FAF8F1" stroke="currentColor" strokeWidth="1.8" />
                  </svg>
                </div>

                {/* Sisi terbuka */}
                <div
                  className={`card-face card-face-back flex items-center justify-center rounded-xl border-2 bg-[#FAF8F1] shadow-[0_6px_14px_rgba(62,76,109,0.12)] ${
                    card.matched
                      ? 'border-[#3E4C6D]/70 bg-[#F4F2E8]'
                      : 'border-[#3E4C6D]'
                  }`}
                >
                  <CardIcon kind={card.kind} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pop-up waktu habis */}
      {gameOver && !showComplete && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#3E4C6D]/25 px-6 backdrop-blur-[3px]">
          <div className="animate-modal-in w-full max-w-[330px] rounded-3xl border border-[#3E4C6D]/18 bg-[#FAF8F1] px-7 py-8 text-center shadow-[0_18px_45px_rgba(62,76,109,0.22)]">
            <h2 className="font-display text-[38px] font-bold leading-tight text-[#3E4C6D]">
              Waktu Habis
            </h2>
            <p className="mt-3 text-[14.5px] font-medium leading-[1.6] text-[#3E4C6D]/85">
              tidak apa-apa, kita coba lagi pelan-pelan ya. kamu pasti bisa!
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#3E4C6D] px-6 py-3 text-[14.5px] font-semibold text-[#FAF8F1] shadow-[0_8px_18px_rgba(62,76,109,0.25)] transition-all duration-150 hover:bg-[#303B56] active:scale-[0.98]"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      {/* Pop-up selesai */}
      {showComplete && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#3E4C6D]/25 px-6 backdrop-blur-[3px]">
          <div className="animate-modal-in w-full max-w-[340px] rounded-3xl border border-[#3E4C6D]/18 bg-[#FAF8F1] px-7 py-8 text-center shadow-[0_18px_45px_rgba(62,76,109,0.22)]">
            <h2 className="font-display text-[40px] font-bold leading-tight text-[#3E4C6D]">
              Indah Sekali!{' '}
              <span aria-hidden="true" className="text-[28px]">
                ✨
              </span>
            </h2>
            <p className="mt-3 text-[15px] font-medium leading-[1.65] text-[#3E4C6D]/90">
              ingatanmu begitu manis, persis seperti aku yang tidak akan pernah
              lupa satu pun momen indah kita. tinggal satu langkah lagi ya.
            </p>
            <button
              type="button"
              onClick={onComplete}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#3E4C6D] px-6 py-3 text-[14.5px] font-semibold text-[#FAF8F1] shadow-[0_8px_18px_rgba(62,76,109,0.25)] transition-all duration-150 hover:bg-[#303B56] active:scale-[0.98]"
            >
              Lanjut ke Puzzle Foto
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
