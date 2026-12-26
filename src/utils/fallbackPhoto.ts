/**
 * Membuat ilustrasi romantis pengganti ketika file foto-puzzle.jpeg tidak ditemukan.
 * Warna diselaraskan dengan palet krem (#EEEBDD), navy (#3E4C6D), dan biru keabu-abuan (#8A9BC0).
 */
export function createFallbackCoupleCanvas(size = 800): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const s = size / 800;

  // Langit senja lembut bernuansa krem ke biru keabu-abuan
  const sky = ctx.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, '#3E4C6D');
  sky.addColorStop(0.38, '#66779B');
  sky.addColorStop(0.68, '#A9B6D1');
  sky.addColorStop(0.88, '#E6DFCE');
  sky.addColorStop(1, '#EEEBDD');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size);

  // Cahaya lembut di belakang bulan
  const moonX = 580 * s;
  const moonY = 185 * s;
  const glow = ctx.createRadialGradient(moonX, moonY, 18 * s, moonX, moonY, 210 * s);
  glow.addColorStop(0, 'rgba(250, 248, 241, 0.72)');
  glow.addColorStop(0.35, 'rgba(238, 235, 221, 0.25)');
  glow.addColorStop(1, 'rgba(238, 235, 221, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 210 * s, 0, Math.PI * 2);
  ctx.fill();

  // Bulan sabit
  ctx.save();
  ctx.fillStyle = '#FAF8F1';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 54 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4B5B7D';
  ctx.beginPath();
  ctx.arc(moonX + 18 * s, moonY - 12 * s, 46 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bintang-bintang halus
  const stars: Array<[number, number, number, number]> = [
    [110, 95, 2.5, 0.85],
    [195, 160, 2, 0.7],
    [280, 82, 3, 0.9],
    [355, 138, 1.8, 0.65],
    [430, 74, 2.6, 0.8],
    [480, 210, 2, 0.55],
    [685, 120, 2.4, 0.8],
    [720, 250, 1.8, 0.6],
    [145, 255, 2, 0.55],
    [260, 240, 2.6, 0.65],
    [390, 285, 1.6, 0.5],
    [640, 310, 2.2, 0.55],
    [82, 180, 1.8, 0.6],
    [520, 108, 1.7, 0.75],
    [742, 85, 2.2, 0.85],
  ];
  for (const [x, y, r, op] of stars) {
    ctx.fillStyle = `rgba(250, 248, 241, ${op})`;
    ctx.beginPath();
    ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Awan tipis di langit
  const drawCloud = (cx: number, cy: number, scale: number, alpha: number) => {
    ctx.save();
    ctx.fillStyle = `rgba(250, 248, 241, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx * s, cy * s, 95 * scale * s, 20 * scale * s, 0, 0, Math.PI * 2);
    ctx.ellipse((cx - 44 * scale) * s, (cy + 4) * s, 56 * scale * s, 16 * scale * s, 0, 0, Math.PI * 2);
    ctx.ellipse((cx + 46 * scale) * s, (cy + 5) * s, 58 * scale * s, 15 * scale * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCloud(210, 355, 1.1, 0.28);
  drawCloud(565, 395, 0.95, 0.24);
  drawCloud(360, 445, 1.25, 0.34);

  // Bukti jauh
  ctx.fillStyle = '#7585A8';
  ctx.beginPath();
  ctx.moveTo(0, 560 * s);
  ctx.quadraticCurveTo(220 * s, 468 * s, 460 * s, 540 * s);
  ctx.quadraticCurveTo(640 * s, 590 * s, 800 * s, 520 * s);
  ctx.lineTo(800 * s, 800 * s);
  ctx.lineTo(0, 800 * s);
  ctx.closePath();
  ctx.fill();

  // Bukit depan
  ctx.fillStyle = '#3E4C6D';
  ctx.beginPath();
  ctx.moveTo(0, 625 * s);
  ctx.quadraticCurveTo(380 * s, 515 * s, 800 * s, 635 * s);
  ctx.lineTo(800 * s, 800 * s);
  ctx.lineTo(0, 800 * s);
  ctx.closePath();
  ctx.fill();

  // Siluet rumput & bunga kecil di sepanjang bukit
  ctx.fillStyle = '#303B56';
  for (let i = 0; i < 32; i++) {
    const gx = (i * 26 + 10) * s;
    const t = gx / (800 * s);
    const hillY =
      (1 - t) * (1 - t) * 625 + 2 * (1 - t) * t * 515 + t * t * 635;
    const gh = (10 + ((i * 7) % 14)) * s;
    ctx.beginPath();
    ctx.moveTo(gx, hillY * s + 6 * s);
    ctx.quadraticCurveTo(gx - 5 * s, hillY * s - gh * 0.5, gx - 8 * s, hillY * s - gh);
    ctx.quadraticCurveTo(gx - 1 * s, hillY * s - gh * 0.4, gx + 4 * s, hillY * s + 6 * s);
    ctx.fill();
  }

  // Lampu hati kecil melayang di sekitar pasangan
  const drawHeart = (
    hx: number,
    hy: number,
    hs: number,
    color: string
  ) => {
    ctx.save();
    ctx.translate(hx * s, hy * s);
    ctx.scale(hs * s, hs * s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-16, -6, -24, 14, 0, 28);
    ctx.bezierCurveTo(24, 14, 16, -6, 0, 8);
    ctx.fill();
    ctx.restore();
  };

  drawHeart(400, 325, 1.05, '#FAF8F1');
  drawHeart(325, 365, 0.55, 'rgba(250, 248, 241, 0.72)');
  drawHeart(478, 355, 0.62, 'rgba(250, 248, 241, 0.78)');
  drawHeart(422, 282, 0.42, 'rgba(250, 248, 241, 0.6)');

  // Siluet pasangan duduk bersama di bukit
  ctx.fillStyle = '#2B354D';

  // Orang kiri (pria)
  ctx.beginPath();
  ctx.arc(365 * s, 456 * s, 26 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(324 * s, 590 * s);
  ctx.quadraticCurveTo(326 * s, 486 * s, 365 * s, 486 * s);
  ctx.quadraticCurveTo(397 * s, 486 * s, 396 * s, 540 * s);
  ctx.lineTo(394 * s, 592 * s);
  ctx.closePath();
  ctx.fill();

  // Orang kanan (wanita menyandar lembut)
  ctx.beginPath();
  ctx.arc(431 * s, 468 * s, 24 * s, 0, Math.PI * 2);
  ctx.fill();
  // Rambut lembut
  ctx.beginPath();
  ctx.ellipse(446 * s, 486 * s, 14 * s, 28 * s, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(400 * s, 592 * s);
  ctx.quadraticCurveTo(399 * s, 496 * s, 431 * s, 494 * s);
  ctx.quadraticCurveTo(466 * s, 494 * s, 474 * s, 592 * s);
  ctx.closePath();
  ctx.fill();

  // Pita / scarf lembut
  ctx.fillStyle = '#8A9BC0';
  ctx.beginPath();
  ctx.ellipse(431 * s, 495 * s, 18 * s, 6 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Teks halus di bagian bawah bukit
  ctx.fillStyle = 'rgba(250, 248, 241, 0.85)';
  ctx.font = `600 ${Math.round(44 * s)}px "Dancing Script", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('kita berdua', 400 * s, 695 * s);

  ctx.fillStyle = 'rgba(238, 235, 221, 0.65)';
  ctx.font = `500 ${Math.round(18 * s)}px "Quicksand", sans-serif`;
  ctx.fillText('letakkan foto-puzzle.jpeg di folder public untuk foto asli', 400 * s, 732 * s);

  return canvas;
}
