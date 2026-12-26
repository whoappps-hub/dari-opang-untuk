export interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  rot: number;
  color: string;
  size: number;
  isHeart?: boolean;
}

interface ConfettiBurstProps {
  pieces: ConfettiPiece[];
}

export function ConfettiBurst({ pieces }: ConfettiBurstProps) {
  if (pieces.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-30"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute block rounded-[2px]"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              width: `${p.size}px`,
              height: p.isHeart ? `${p.size}px` : `${Math.max(4, p.size * 0.55)}px`,
              backgroundColor: p.isHeart ? 'transparent' : p.color,
              color: p.color,
              '--tx': `${p.tx}px`,
              '--ty': `${p.ty}px`,
              '--rot': `${p.rot}deg`,
            } as React.CSSProperties
          }
        >
          {p.isHeart ? (
            <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
              <path d="M12 21s-7.2-4.65-9.5-9.15C.9 8.7 2.85 5 6.85 5c2.2 0 3.7 1.2 5.15 2.95C13.45 6.2 14.95 5 17.15 5c4 0 5.95 3.7 4.35 6.85C19.2 16.35 12 21 12 21Z" />
            </svg>
          ) : null}
        </span>
      ))}
    </div>
  );
}
