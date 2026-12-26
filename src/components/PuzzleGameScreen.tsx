import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfettiBurst, type ConfettiPiece } from './ConfettiBurst';
import { playCompleteSound, playSnapSound } from '../utils/audio';
import { createFallbackCoupleCanvas } from '../utils/fallbackPhoto';

interface PuzzleGameScreenProps {
  fotoUrl: string;
  onComplete: () => void;
}

interface PieceEdge {
  top: number; // 0 flat, 1 tab out, -1 slot in
  right: number;
  bottom: number;
  left: number;
}

interface JigsawPieceData {
  id: number;
  row: number;
  col: number;
  edges: PieceEdge;
  dataUrl: string;
  correctX: number; // top-left of cell inside stage
  correctY: number;
  x: number; // top-left of cell inside stage (current dragged position)
  y: number;
  zIndex: number;
  locked: boolean;
}

const GRID = 4;
const TOTAL_PIECES = GRID * GRID;

/**
 * Membangun sisi jigsaw deterministik agar setiap kepingan saling mengunci sempurna.
 */
function buildEdgesGrid(): PieceEdge[][] {
  const edges: PieceEdge[][] = Array.from({ length: GRID }, () =>
    Array.from({ length: GRID }, () => ({ top: 0, right: 0, bottom: 0, left: 0 }))
  );

  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (r > 0) {
        edges[r][c].top = -edges[r - 1][c].bottom;
      }
      if (c > 0) {
        edges[r][c].left = -edges[r][c - 1].right;
      }
      if (c < GRID - 1) {
        edges[r][c].right = (r + c) % 2 === 0 ? 1 : -1;
      }
      if (r < GRID - 1) {
        edges[r][c].bottom = (r * 3 + c) % 2 === 0 ? -1 : 1;
      }
    }
  }
  return edges;
}

/**
 * Menggambar path satu kepingan jigsaw dengan lekukan Bezier halus.
 */
function tracePiecePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  edges: PieceEdge
) {
  const tab = size * 0.22;

  ctx.beginPath();
  ctx.moveTo(x, y);

  // Top edge (left -> right)
  if (edges.top === 0) {
    ctx.lineTo(x + size, y);
  } else {
    const dir = -edges.top; // outward is -y
    ctx.lineTo(x + size * 0.34, y);
    ctx.bezierCurveTo(
      x + size * 0.36,
      y + dir * tab * 0.15,
      x + size * 0.28,
      y + dir * tab * 0.95,
      x + size * 0.5,
      y + dir * tab
    );
    ctx.bezierCurveTo(
      x + size * 0.72,
      y + dir * tab * 0.95,
      x + size * 0.64,
      y + dir * tab * 0.15,
      x + size * 0.66,
      y
    );
    ctx.lineTo(x + size, y);
  }

  // Right edge (top -> bottom)
  if (edges.right === 0) {
    ctx.lineTo(x + size, y + size);
  } else {
    const dir = edges.right; // outward is +x
    ctx.lineTo(x + size, y + size * 0.34);
    ctx.bezierCurveTo(
      x + size + dir * tab * 0.15,
      y + size * 0.36,
      x + size + dir * tab * 0.95,
      y + size * 0.28,
      x + size + dir * tab,
      y + size * 0.5
    );
    ctx.bezierCurveTo(
      x + size + dir * tab * 0.95,
      y + size * 0.72,
      x + size + dir * tab * 0.15,
      y + size * 0.64,
      x + size,
      y + size * 0.66
    );
    ctx.lineTo(x + size, y + size);
  }

  // Bottom edge (right -> left)
  if (edges.bottom === 0) {
    ctx.lineTo(x, y + size);
  } else {
    const dir = edges.bottom; // outward is +y
    ctx.lineTo(x + size * 0.66, y + size);
    ctx.bezierCurveTo(
      x + size * 0.64,
      y + size + dir * tab * 0.15,
      x + size * 0.72,
      y + size + dir * tab * 0.95,
      x + size * 0.5,
      y + size + dir * tab
    );
    ctx.bezierCurveTo(
      x + size * 0.28,
      y + size + dir * tab * 0.95,
      x + size * 0.36,
      y + size + dir * tab * 0.15,
      x + size * 0.34,
      y + size
    );
    ctx.lineTo(x, y + size);
  }

  // Left edge (bottom -> top)
  if (edges.left === 0) {
    ctx.lineTo(x, y);
  } else {
    const dir = -edges.left; // outward is -x
    ctx.lineTo(x, y + size * 0.66);
    ctx.bezierCurveTo(
      x + dir * tab * 0.15,
      y + size * 0.64,
      x + dir * tab * 0.95,
      y + size * 0.72,
      x + dir * tab,
      y + size * 0.5
    );
    ctx.bezierCurveTo(
      x + dir * tab * 0.95,
      y + size * 0.28,
      x + dir * tab * 0.15,
      y + size * 0.36,
      x,
      y + size * 0.34
    );
    ctx.lineTo(x, y);
  }

  ctx.closePath();
}

function loadPuzzleSourceCanvas(fotoUrl: string, size = 800): Promise<{ canvas: HTMLCanvasElement; isFallback: boolean }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ canvas: createFallbackCoupleCanvas(size), isFallback: true });
        return;
      }
      // Crop tengah agar rasio foto apa pun selalu pas di bingkai persegi
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const minSide = Math.min(iw, ih);
      const sx = (iw - minSide) / 2;
      const sy = (ih - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      resolve({ canvas, isFallback: false });
    };

    img.onerror = () => {
      resolve({ canvas: createFallbackCoupleCanvas(size), isFallback: true });
    };

    img.src = fotoUrl;
  });
}

export function PuzzleGameScreen({ fotoUrl, onComplete }: PuzzleGameScreenProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [boardSize, setBoardSize] = useState(288);
  const [boardOffset, setBoardOffset] = useState({ x: 36, y: 12 });
  const [pieces, setPieces] = useState<JigsawPieceData[]>([]);
  const [lockedCount, setLockedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [completeImageUrl, setCompleteImageUrl] = useState<string>('');
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  const dragStateRef = useRef<{
    id: number;
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const topZRef = useRef(20);
  const nextConfettiIdRef = useRef(1);
  const boardMetricsRef = useRef({
    boardSize: 288,
    cellSize: 72,
    boardX: 36,
    boardY: 12,
    stageWidth: 360,
    stageHeight: 560,
  });

  const spawnConfetti = useCallback((cx: number, cy: number, count = 14) => {
    const palette = ['#8A9BC0', '#3E4C6D', '#B4C0D8', '#FAF8F1', '#6E82AD'];
    const baseId = nextConfettiIdRef.current++;
    const list: ConfettiPiece[] = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const dist = 32 + Math.random() * 84;
      return {
        id: baseId * 100 + i,
        x: cx,
        y: cy,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 14,
        rot: (Math.random() - 0.5) * 300,
        color: palette[i % palette.length],
        size: 5 + Math.random() * 5,
        isHeart: i % 5 === 0,
      };
    });
    setConfetti((prev) => [...prev.slice(-40), ...list]);
    const ids = new Set(list.map((p) => p.id));
    window.setTimeout(() => {
      setConfetti((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 900);
  }, []);

  // Inisialisasi & potong 16 kepingan jigsaw dari foto atau ilustrasi pengganti
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      // Beri waktu 1 frame agar dimensi viewport terukur akurat
      await new Promise((r) => window.requestAnimationFrame(r));
      if (cancelled) return;

      const stageEl = stageRef.current;
      const stageWidth = stageEl ? stageEl.clientWidth : Math.min(390, window.innerWidth);
      const stageHeight = stageEl ? stageEl.clientHeight : Math.max(480, window.innerHeight - 110);

      // Pastikan papan + area acak kepingan di bawahnya selalu muat tanpa scroll
      const maxBoardByWidth = stageWidth - 36;
      const maxBoardByHeight = Math.floor(stageHeight * 0.54);
      const size = Math.max(220, Math.min(308, maxBoardByWidth, maxBoardByHeight));
      const snappedSize = Math.floor(size / GRID) * GRID;
      const cellSize = snappedSize / GRID;
      const boardX = Math.floor((stageWidth - snappedSize) / 2);
      const boardY = 8;

      boardMetricsRef.current = {
        boardSize: snappedSize,
        cellSize,
        boardX,
        boardY,
        stageWidth,
        stageHeight,
      };
      setBoardSize(snappedSize);
      setBoardOffset({ x: boardX, y: boardY });

      const { canvas: sourceCanvas } = await loadPuzzleSourceCanvas(fotoUrl, 800);
      if (cancelled) return;

      setCompleteImageUrl(sourceCanvas.toDataURL('image/jpeg', 0.92));

      const edgesGrid = buildEdgesGrid();
      const srcCell = sourceCanvas.width / GRID;
      const padRatio = 0.28; // ruang untuk tonjolan tab agar tidak terpotong
      const srcPad = srcCell * padRatio;
      const sliceCanvasSize = Math.ceil(srcCell + srcPad * 2);

      // Acak urutan posisi tray di bawah bingkai
      const indices = Array.from({ length: TOTAL_PIECES }, (_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }

      const trayTop = boardY + snappedSize + 18;
      const trayHeight = Math.max(120, stageHeight - trayTop - cellSize - 10);
      const maxX = Math.max(12, stageWidth - cellSize - 12);

      const generatedPieces: JigsawPieceData[] = [];
      let order = 0;

      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const edges = edgesGrid[r][c];
          const pieceCanvas = document.createElement('canvas');
          pieceCanvas.width = sliceCanvasSize;
          pieceCanvas.height = sliceCanvasSize;
          const pctx = pieceCanvas.getContext('2d');
          if (!pctx) continue;

          // Potong gambar dengan bentuk jigsaw
          pctx.save();
          tracePiecePath(pctx, srcPad, srcPad, srcCell, edges);
          pctx.clip();
          pctx.drawImage(
            sourceCanvas,
            c * srcCell - srcPad,
            r * srcCell - srcPad,
            sliceCanvasSize,
            sliceCanvasSize,
            0,
            0,
            sliceCanvasSize,
            sliceCanvasSize
          );
          pctx.restore();

          // Garis tepi halus agar tiap keping mudah dikenali
          pctx.save();
          tracePiecePath(pctx, srcPad, srcPad, srcCell, edges);
          pctx.strokeStyle = 'rgba(250, 248, 241, 0.72)';
          pctx.lineWidth = 3;
          pctx.stroke();
          pctx.strokeStyle = 'rgba(62, 76, 109, 0.35)';
          pctx.lineWidth = 1.2;
          pctx.stroke();
          pctx.restore();

          const slotIdx = indices[order++];
          const trayCol = slotIdx % 4;
          const trayRow = Math.floor(slotIdx / 4);

          const baseTrayX =
            14 + (trayCol / 3) * Math.max(10, maxX - 18) + (Math.random() - 0.5) * 16;
          const baseTrayY =
            trayTop +
            (trayRow / 3) * Math.max(30, trayHeight - 6) +
            (Math.random() - 0.5) * 14;

          generatedPieces.push({
            id: r * GRID + c,
            row: r,
            col: c,
            edges,
            dataUrl: pieceCanvas.toDataURL('image/png'),
            correctX: boardX + c * cellSize,
            correctY: boardY + r * cellSize,
            x: Math.max(8, Math.min(maxX, baseTrayX)),
            y: Math.max(trayTop - 6, Math.min(stageHeight - cellSize - 6, baseTrayY)),
            zIndex: 10 + (slotIdx % 8),
            locked: false,
          });
        }
      }

      if (!cancelled) {
        setPieces(generatedPieces);
        setIsReady(true);
      }
    };

    init();
    return () => {
      cancelled = true;
    };
  }, [fotoUrl]);

  const cellSize = boardSize / GRID;
  const padPx = cellSize * 0.28;
  const pieceRenderSize = cellSize + padPx * 2;

  const handlePiecePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    piece: JigsawPieceData
  ) => {
    if (piece.locked || showComplete) return;
    const stageEl = stageRef.current;
    if (!stageEl) return;
    e.stopPropagation();

    const rect = stageEl.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    topZRef.current += 1;
    const newZ = topZRef.current;

    dragStateRef.current = {
      id: piece.id,
      pointerId: e.pointerId,
      offsetX: pointerX - piece.x,
      offsetY: pointerY - piece.y,
    };

    setDraggingId(piece.id);
    setPieces((prev) =>
      prev.map((p) => (p.id === piece.id ? { ...p, zIndex: newZ } : p))
    );
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePiecePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const rect = stageEl.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    const { cellSize: cs, stageWidth, stageHeight } = boardMetricsRef.current;
    const nextX = Math.max(-8, Math.min(stageWidth - cs + 8, pointerX - drag.offsetX));
    const nextY = Math.max(-8, Math.min(stageHeight - cs + 8, pointerY - drag.offsetY));

    setPieces((prev) =>
      prev.map((p) => (p.id === drag.id ? { ...p, x: nextX, y: nextY } : p))
    );
  };

  const handlePiecePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = null;
    setDraggingId(null);

    const { cellSize: cs, boardSize: bs, boardX, boardY } = boardMetricsRef.current;
    const snapDist = cs * 0.36;

    setPieces((prev) => {
      const piece = prev.find((p) => p.id === drag.id);
      if (!piece || piece.locked) return prev;

      const dist = Math.hypot(piece.x - piece.correctX, piece.y - piece.correctY);
      if (dist <= snapDist) {
        playSnapSound();
        spawnConfetti(piece.correctX + cs / 2, piece.correctY + cs / 2, 10);

        const nextPieces = prev.map((p) =>
          p.id === piece.id
            ? { ...p, x: p.correctX, y: p.correctY, locked: true, zIndex: 2 }
            : p
        );

        const newLockedCount = nextPieces.filter((p) => p.locked).length;
        setLockedCount(newLockedCount);

        if (newLockedCount === TOTAL_PIECES) {
          playCompleteSound();
          spawnConfetti(boardX + bs / 2, boardY + bs / 2, 30);
          window.setTimeout(() => {
            setShowComplete(true);
          }, 550);
        }
        return nextPieces;
      }

      return prev;
    });
  };

  return (
    <section className="animate-screen-in relative z-10 flex h-[100dvh] w-full flex-col items-center overflow-hidden pt-5 pb-3 select-none">
      {/* Judul */}
      <div className="mb-3 flex items-center gap-2.5 rounded-2xl border border-[#3E4C6D]/12 bg-[#FAF8F1]/95 px-5 py-2 shadow-[0_6px_18px_rgba(62,76,109,0.1)]">
        <span aria-hidden="true" className="text-base">
          🧩
        </span>
        <span className="font-display text-[26px] font-bold leading-none text-[#3E4C6D]">
          susun kepingan
        </span>
        <span className="ml-1 text-[12.5px] font-semibold text-[#8A9BC0] tabular-nums">
          {lockedCount}/{TOTAL_PIECES}
        </span>
      </div>

      {/* Panggung puzzle (bingkai + area kepingan di bawah) */}
      <div
        ref={stageRef}
        className="relative w-full max-w-[400px] flex-1 touch-none overflow-hidden"
      >
        <ConfettiBurst pieces={confetti} />

        {/* Bingkai tujuan */}
        <div
          className="absolute rounded-xl border-2 border-dashed border-[#3E4C6D]/45 bg-[#FAF8F1] shadow-[0_8px_24px_rgba(62,76,109,0.08)] overflow-hidden"
          style={{
            left: `${boardOffset.x}px`,
            top: `${boardOffset.y}px`,
            width: `${boardSize}px`,
            height: `${boardSize}px`,
          }}
          aria-hidden="true"
        >
          {/* Panduan sangat samar agar pengguna tidak bingung */}
          {completeImageUrl && (
            <img
              src={completeImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover transition-opacity duration-500 ${
                lockedCount === TOTAL_PIECES ? 'opacity-100' : 'opacity-[0.07]'
              }`}
              draggable={false}
            />
          )}
        </div>

        {/* Status memuat singkat */}
        {!isReady && (
          <div className="pointer-events-none absolute inset-x-0 top-32 flex justify-center">
            <span className="text-[14px] font-medium text-[#3E4C6D]/70">
              menyiapkan kepingan puzzle...
            </span>
          </div>
        )}

        {/* 16 Kepingan Jigsaw */}
        {pieces.map((piece) => {
          const isDragging = draggingId === piece.id;
          return (
            <div
              key={piece.id}
              onPointerDown={(e) => handlePiecePointerDown(e, piece)}
              onPointerMove={handlePiecePointerMove}
              onPointerUp={handlePiecePointerUp}
              onPointerCancel={handlePiecePointerUp}
              className={`absolute top-0 left-0 touch-none will-change-transform ${
                piece.locked
                  ? 'pointer-events-none'
                  : 'cursor-grab active:cursor-grabbing'
              }`}
              style={{
                width: `${pieceRenderSize}px`,
                height: `${pieceRenderSize}px`,
                zIndex: piece.zIndex,
                transform: `translate3d(${piece.x - padPx}px, ${piece.y - padPx}px, 0) scale(${
                  isDragging ? 1.05 : 1
                })`,
                transition: isDragging
                  ? 'none'
                  : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                filter: piece.locked
                  ? 'none'
                  : isDragging
                    ? 'drop-shadow(0 12px 16px rgba(62,76,109,0.28))'
                    : 'drop-shadow(0 4px 6px rgba(62,76,109,0.18))',
              }}
            >
              <img
                src={piece.dataUrl}
                alt={`Keping puzzle ${piece.id + 1}`}
                draggable={false}
                className="pointer-events-none h-full w-full select-none"
              />
            </div>
          );
        })}

        {/* Tampilan foto penuh mulus setelah semua keping terpasang */}
        {lockedCount === TOTAL_PIECES && completeImageUrl && (
          <div
            className="pointer-events-none absolute z-20 overflow-hidden rounded-xl shadow-[0_10px_28px_rgba(62,76,109,0.18)]"
            style={{
              left: `${boardOffset.x}px`,
              top: `${boardOffset.y}px`,
              width: `${boardSize}px`,
              height: `${boardSize}px`,
            }}
          >
            <img
              src={completeImageUrl}
              alt="Foto kenangan lengkap"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Pop-up selesai */}
      {showComplete && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#3E4C6D]/25 px-6 backdrop-blur-[3px]">
          <div className="animate-modal-in w-full max-w-[340px] rounded-3xl border border-[#3E4C6D]/18 bg-[#FAF8F1] px-7 py-8 text-center shadow-[0_18px_45px_rgba(62,76,109,0.22)]">
            <h2 className="font-display text-[38px] font-bold leading-tight text-[#3E4C6D]">
              Sempurna Sekali!{' '}
              <span aria-hidden="true" className="text-[28px]">
                🧩
              </span>
            </h2>
            <p className="mt-3 text-[15px] font-medium leading-[1.65] text-[#3E4C6D]/90">
              seperti kepingan hati yang akhirnya saling melengkapi dan menjadi
              utuh hanya jika ada kamu. sekarang waktunya membaca surat yang
              kusimpan khusus untukmu.
            </p>
            <button
              type="button"
              onClick={onComplete}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#3E4C6D] px-6 py-3 text-[14.5px] font-semibold text-[#FAF8F1] shadow-[0_8px_18px_rgba(62,76,109,0.25)] transition-all duration-150 hover:bg-[#303B56] active:scale-[0.98]"
            >
              <span>Baca Surat</span>
              <span aria-hidden="true">💌</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
