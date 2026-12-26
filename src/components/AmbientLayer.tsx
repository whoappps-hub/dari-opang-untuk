import { useMemo } from 'react';

interface AmbientNote {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  symbol: string;
}

interface AmbientDot {
  id: number;
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
}

interface RainHeart {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  swayX: number;
  maxOp: number;
  color: string;
  startRot: number;
  midRot: number;
  endRot: number;
}

interface AmbientLayerProps {
  heartRain?: boolean;
}

export function AmbientLayer({ heartRain = false }: AmbientLayerProps) {
  const notes = useMemo<AmbientNote[]>(
    () => [
      { id: 1, left: 12, size: 15, duration: 15, delay: 0, symbol: '♪' },
      { id: 2, left: 32, size: 13, duration: 18, delay: 4, symbol: '♫' },
      { id: 3, left: 56, size: 16, duration: 16, delay: 8, symbol: '♪' },
      { id: 4, left: 74, size: 14, duration: 19, delay: 2, symbol: '♫' },
      { id: 5, left: 88, size: 13, duration: 17, delay: 6, symbol: '♪' },
      { id: 6, left: 44, size: 12, duration: 20, delay: 11, symbol: '♪' },
    ],
    []
  );

  const particles = useMemo<AmbientDot[]>(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: ((i * 37 + 9) % 94) + 3,
        top: ((i * 23 + 14) % 86) + 7,
        size: 3 + (i % 4),
        duration: 7 + (i % 5) * 1.4,
        delay: (i * 0.9) % 7,
        driftX: (i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 5),
      })),
    []
  );

  const rainHearts = useMemo<RainHeart[]>(() => {
    const colors = ['#8A9BC0', '#A3B2D1', '#B8C4DD', '#96A6C8'];
    return Array.from({ length: 24 }, (_, i) => ({
      id: i,
      left: ((i * 29 + 5) % 96) + 2,
      size: 11 + (i % 4) * 4,
      duration: 6.8 + (i % 6) * 1.15,
      delay: (i * 0.65) % 8,
      swayX: (i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 6),
      maxOp: 0.28 + (i % 4) * 0.11,
      color: colors[i % colors.length],
      startRot: -12 + (i % 5) * 5,
      midRot: 8 + (i % 4) * 4,
      endRot: -10 + (i % 3) * 6,
    }));
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Partikel lembut melayang */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute rounded-full bg-[#8A9BC0]/35"
          style={
            {
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--drift-x': `${p.driftX}px`,
              animation: `float-particle ${p.duration}s ease-in-out ${p.delay}s infinite`,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Not musik halus */}
      {notes.map((n) => (
        <span
          key={n.id}
          className="absolute bottom-[-24px] text-[#3E4C6D]/45 select-none"
          style={{
            left: `${n.left}%`,
            fontSize: `${n.size}px`,
            animation: `float-up-note ${n.duration}s linear ${n.delay}s infinite`,
          }}
        >
          {n.symbol}
        </span>
      ))}

      {/* Hujan hati lembut khusus layar surat */}
      {heartRain &&
        rainHearts.map((h) => (
          <svg
            key={h.id}
            viewBox="0 0 24 24"
            className="absolute top-[-28px]"
            style={
              {
                left: `${h.left}%`,
                width: `${h.size}px`,
                height: `${h.size}px`,
                color: h.color,
                '--sway-x': `${h.swayX}px`,
                '--max-op': h.maxOp,
                '--start-rot': `${h.startRot}deg`,
                '--mid-rot': `${h.midRot}deg`,
                '--end-rot': `${h.endRot}deg`,
                animation: `heart-rain-fall ${h.duration}s linear ${h.delay}s infinite`,
              } as React.CSSProperties
            }
            fill="currentColor"
          >
            <path d="M12 21s-7.2-4.65-9.5-9.15C.9 8.7 2.85 5 6.85 5c2.2 0 3.7 1.2 5.15 2.95C13.45 6.2 14.95 5 17.15 5c4 0 5.95 3.7 4.35 6.85C19.2 16.35 12 21 12 21Z" />
          </svg>
        ))}
    </div>
  );
}
