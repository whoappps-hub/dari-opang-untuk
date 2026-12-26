import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfettiBurst, type ConfettiPiece } from './ConfettiBurst';
import {
  playCompleteSound,
  playHitSound,
  playMissSound,
  playShootSound,
} from '../utils/audio';

interface ArrowGameScreenProps {
  onComplete: () => void;
}

interface FlyingArrow {
  id: number;
  x: number;
  y: number;
}

interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  isHit: boolean;
}

const TARGET_HITS = 10;

export function ArrowGameScreen({ onComplete }: ArrowGameScreenProps) {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const arenaSizeRef = useRef({ width: 390, height: 700 });

  const [hits, setHits] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [isAiming, setIsAiming] = useState(false);
  const [aimX, setAimX] = useState(195);
  const [heartPos, setHeartPos] = useState({ x: 195, y: 150, scale: 1 });
  const [arrows, setArrows] = useState<FlyingArrow[]>([]);
  const [feedbacks, setFeedbacks] = useState<FloatingText[]>([]);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  const hitsRef = useRef(0);
  const completedRef = useRef(false);
  const aimXRef = useRef(195);
  const heartRef = useRef({
    x: 195,
    y: 150,
    vx: 130,
    baseY: 150,
    phase: 0,
    pulseTimer: 0,
  });
  const arrowsRef = useRef<FlyingArrow[]>([]);
  const nextIdRef = useRef(1);
  const draggingPointerIdRef = useRef<number | null>(null);

  const spawnConfetti = useCallback((cx: number, cy: number, count = 16) => {
    const palette = ['#8A9BC0', '#3E4C6D', '#B4C0D8', '#FAF8F1', '#6E82AD'];
    const baseId = nextIdRef.current++;
    const pieces: ConfettiPiece[] = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 36 + Math.random() * 88;
      return {
        id: baseId * 100 + i,
        x: cx,
        y: cy,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 12,
        rot: (Math.random() - 0.5) * 320,
        color: palette[i % palette.length],
        size: 5 + Math.random() * 6,
        isHeart: i % 5 === 0,
      };
    });
    setConfetti((prev) => [...prev.slice(-48), ...pieces]);
    const ids = new Set(pieces.map((p) => p.id));
    window.setTimeout(() => {
      setConfetti((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 900);
  }, []);

  const spawnFeedback = useCallback(
    (x: number, y: number, text: string, isHit: boolean) => {
      const id = nextIdRef.current++;
      const clampedX = Math.max(58, Math.min(arenaSizeRef.current.width - 58, x));
      setFeedbacks((prev) => [...prev.slice(-5), { id, x: clampedX, y, text, isHit }]);
      window.setTimeout(() => {
        setFeedbacks((prev) => prev.filter((f) => f.id !== id));
      }, 950);
    },
    []
  );

  // Measure arena size responsively
  useEffect(() => {
    const updateSize = () => {
      const el = arenaRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const width = Math.max(280, rect.width);
      const height = Math.max(460, rect.height);
      arenaSizeRef.current = { width, height };
      const baseY = Math.min(190, Math.max(142, height * 0.23));
      heartRef.current.baseY = baseY;
      heartRef.current.y = baseY;
      heartRef.current.x = Math.min(Math.max(heartRef.current.x, 48), width - 48);
      aimXRef.current = Math.min(Math.max(aimXRef.current, 36), width - 36);
      setAimX(aimXRef.current);
      setHeartPos((prev) => ({ ...prev, x: heartRef.current.x, y: baseY }));
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Main animation loop (60fps smooth motion + hit detection)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { width } = arenaSizeRef.current;
      const heart = heartRef.current;
      const padding = 44;

      // Gerakkan hati lembut ke kiri dan kanan
      heart.phase += dt * 2.2;
      heart.x += heart.vx * dt;
      if (heart.x <= padding) {
        heart.x = padding;
        heart.vx = Math.abs(heart.vx);
      } else if (heart.x >= width - padding) {
        heart.x = width - padding;
        heart.vx = -Math.abs(heart.vx);
      }
      heart.y = heart.baseY + Math.sin(heart.phase) * 14;
      if (heart.pulseTimer > 0) {
        heart.pulseTimer = Math.max(0, heart.pulseTimer - dt * 4);
      }

      // Gerakkan semua panah lurus ke atas & cek tumbukan
      if (arrowsRef.current.length > 0) {
        const speed = 640;
        const surviving: FlyingArrow[] = [];
        let changed = false;

        for (const arrow of arrowsRef.current) {
          const nextY = arrow.y - speed * dt;
          const dx = Math.abs(arrow.x - heart.x);
          const dy = Math.abs(nextY - heart.y);

          if (!completedRef.current && dx <= 34 && dy <= 34) {
            // Kena hati!
            changed = true;
            playHitSound();
            spawnConfetti(heart.x, heart.y, 18);
            spawnFeedback(heart.x, heart.y - 10, 'Kena!', true);
            heart.pulseTimer = 1;

            // Variasikan arah & sedikit percepat agar tetap seru
            const newHits = Math.min(TARGET_HITS, hitsRef.current + 1);
            hitsRef.current = newHits;
            setHits(newHits);

            const dir = Math.random() > 0.5 ? 1 : -1;
            const nextSpeed = 128 + newHits * 10 + Math.random() * 24;
            heart.vx = dir * nextSpeed;

            if (newHits >= TARGET_HITS) {
              completedRef.current = true;
              playCompleteSound();
              spawnConfetti(width / 2, 220, 28);
              window.setTimeout(() => {
                setShowModal(true);
              }, 480);
            }
            continue;
          }

          if (nextY < -44) {
            changed = true;
            if (!completedRef.current) {
              playMissSound();
              spawnFeedback(arrow.x, 96, 'Meleset!', false);
            }
            continue;
          }

          surviving.push({ ...arrow, y: nextY });
          changed = true;
        }

        if (changed) {
          arrowsRef.current = surviving;
          setArrows(surviving);
        }
      }

      setHeartPos({
        x: heart.x,
        y: heart.y,
        scale: 1 + Math.sin(heart.pulseTimer * Math.PI) * 0.22,
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [spawnConfetti, spawnFeedback]);

  const updateAimFromClientX = useCallback((clientX: number) => {
    const el = arenaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const localX = clientX - rect.left;
    const clamped = Math.max(32, Math.min(rect.width - 32, localX));
    aimXRef.current = clamped;
    setAimX(clamped);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (showModal || completedRef.current) return;
    if (draggingPointerIdRef.current !== null) return;
    draggingPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateAimFromClientX(e.clientX);
    setIsAiming(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingPointerIdRef.current !== e.pointerId) return;
    updateAimFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingPointerIdRef.current !== e.pointerId) return;
    draggingPointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    setIsAiming(false);

    if (showModal || completedRef.current) return;
    playShootSound();
    const startY = arenaSizeRef.current.height - 96;
    const newArrow: FlyingArrow = {
      id: nextIdRef.current++,
      x: aimXRef.current,
      y: startY,
    };
    arrowsRef.current = [...arrowsRef.current.slice(-4), newArrow];
    setArrows(arrowsRef.current);
  };

  const launcherY = Math.max(380, arenaSizeRef.current.height - 76);

  return (
    <section className="animate-screen-in relative z-10 flex h-[100dvh] w-full flex-col items-center overflow-hidden select-none">
      {/* Penghitung di atas */}
      <div className="pointer-events-none relative z-20 mt-6 flex items-center gap-2 rounded-2xl bg-[#FAF8F1]/95 px-5 py-2.5 shadow-[0_6px_20px_rgba(62,76,109,0.12)] border border-[#3E4C6D]/12">
        <span aria-hidden="true" className="text-base">
          🏹
        </span>
        <span className="text-[14px] font-semibold tracking-tight text-[#3E4C6D] tabular-nums whitespace-nowrap">
          Hati yang Kena: {hits} / {TARGET_HITS}
        </span>
      </div>

      {/* Arena sentuh penuh */}
      <div
        ref={arenaRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative -mt-12 w-full max-w-[440px] flex-1 touch-none overflow-hidden cursor-crosshair"
        aria-label="Arena game panah. Geser untuk membidik dan lepas untuk menembak."
      >
        <ConfettiBurst pieces={confetti} />

        {/* Hati yang bergerak di atas */}
        <div
          className="pointer-events-none absolute top-0 left-0 z-10 will-change-transform"
          style={{
            transform: `translate3d(${heartPos.x - 32}px, ${heartPos.y - 30}px, 0) scale(${heartPos.scale})`,
          }}
        >
          <svg
            viewBox="0 0 64 60"
            className="h-[60px] w-[64px] drop-shadow-[0_6px_12px_rgba(62,76,109,0.2)]"
            aria-hidden="true"
          >
            <path
              d="M32 54.5C29.4 52.3 7 35.6 7 19.6C7 10.6 14 4 22.4 4C27.2 4 30.8 6.4 32 9.4C33.2 6.4 36.8 4 41.6 4C50 4 57 10.6 57 19.6C57 35.6 34.6 52.3 32 54.5Z"
              fill="#8A9BC0"
              stroke="#3E4C6D"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M17.5 16.5C18.5 13 21.5 10.8 25 10.6"
              stroke="#FAF8F1"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.65"
            />
          </svg>
        </div>

        {/* Garis bidik halus saat digeser */}
        {isAiming && (
          <div
            className="pointer-events-none absolute top-20 bottom-24 w-0 border-l-2 border-dashed border-[#3E4C6D]/30"
            style={{
              left: `${aimX}px`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Panah meluncur */}
        {arrows.map((arrow) => (
          <div
            key={arrow.id}
            className="pointer-events-none absolute top-0 left-0 z-10 will-change-transform"
            style={{
              transform: `translate3d(${arrow.x - 10}px, ${arrow.y - 24}px, 0)`,
            }}
          >
            <svg viewBox="0 0 20 48" className="h-12 w-5" aria-hidden="true">
              <line
                x1="10"
                y1="10"
                x2="10"
                y2="44"
                stroke="#3E4C6D"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M4 16L10 4L16 16"
                fill="none"
                stroke="#3E4C6D"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5 42L10 37L15 42"
                fill="none"
                stroke="#8A9BC0"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}

        {/* Teks feedback "Kena!" / "Meleset!" */}
        {feedbacks.map((fb) => (
          <span
            key={fb.id}
            className={`animate-feedback-float pointer-events-none absolute z-20 font-display text-[32px] font-bold whitespace-nowrap ${
              fb.isHit ? 'text-[#3E4C6D]' : 'text-[#8A9BC0]'
            }`}
            style={{
              left: `${fb.x}px`,
              top: `${fb.y}px`,
            }}
          >
            {fb.text}
          </span>
        ))}

        {/* Petunjuk halus sebelum pertama kali menembak */}
        {hits === 0 && arrows.length === 0 && !isAiming && (
          <p className="pointer-events-none absolute inset-x-6 bottom-28 text-center text-[13.5px] font-medium text-[#3E4C6D]/65">
            geser jari untuk membidik, lalu lepas untuk menembak
          </p>
        )}

        {/* Peluncur panah di bawah */}
        <div
          className="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
          style={{
            transform: `translate3d(${aimX - 24}px, ${launcherY - 24}px, 0) scale(${isAiming ? 1.08 : 1})`,
            transition: isAiming ? 'none' : 'transform 160ms ease-out',
          }}
        >
          <svg viewBox="0 0 48 56" className="h-14 w-12" aria-hidden="true">
            {/* Busur kecil sederhana */}
            <path
              d="M8 38C12 24 36 24 40 38"
              fill="none"
              stroke="#8A9BC0"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <line
              x1="8"
              y1="38"
              x2="40"
              y2="38"
              stroke="#3E4C6D"
              strokeWidth="1.6"
              strokeDasharray="3 3"
              opacity="0.55"
            />
            {/* Anak panah siap tembak */}
            <line
              x1="24"
              y1="8"
              x2="24"
              y2="46"
              stroke="#3E4C6D"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              d="M16 17L24 6L32 17"
              fill="none"
              stroke="#3E4C6D"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Pop-up selesai */}
      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#3E4C6D]/25 px-6 backdrop-blur-[3px]">
          <div className="animate-modal-in w-full max-w-[340px] rounded-3xl border border-[#3E4C6D]/18 bg-[#FAF8F1] px-7 py-8 text-center shadow-[0_18px_45px_rgba(62,76,109,0.22)]">
            <h2 className="font-display text-[40px] font-bold leading-tight text-[#3E4C6D]">
              Sempurna!{' '}
              <span aria-hidden="true" className="text-[30px]">
                💙
              </span>
            </h2>
            <p className="mt-3 text-[15px] font-medium leading-[1.65] text-[#3E4C6D]/90">
              hebat sekali! semua hati berhasil kamu temukan. sejak awal sampai
              selamanya, hati ini memang hanya milik kamu seorang saja.
            </p>
            <button
              type="button"
              onClick={onComplete}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#3E4C6D] px-6 py-3 text-[14.5px] font-semibold text-[#FAF8F1] shadow-[0_8px_18px_rgba(62,76,109,0.25)] transition-all duration-150 hover:bg-[#303B56] active:scale-[0.98]"
            >
              Lanjut ke Cocokkan Kartu
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
