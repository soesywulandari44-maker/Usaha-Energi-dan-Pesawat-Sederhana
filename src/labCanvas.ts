import { APP_CONFIG, type LabRecord } from './config';
import { fmtNum } from './utils';

export function getActivityLabel(v: number): string {
  if (v === 0) return 'Diam / Istirahat';
  if (v <= 2.5) return 'Jalan Santai';
  if (v <= 5.0) return 'Jalan Cepat';
  if (v <= 7.5) return 'Lari Ringan';
  return 'Dorong Penuh / Sprint';
}

export function computePhysics(v: number, m: number, h: number, t: number) {
  const g = APP_CONFIG.fisika.g;
  const ep = m * g * h;
  const ek = 0.5 * m * v * v;
  const em = ep + ek;
  const usaha = em;
  const daya = t > 0 ? usaha / t : 0;
  return { ep, ek, em, usaha, daya };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function draw3DBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  yBottom: number,
  width: number,
  maxH: number,
  ratio: number,
  colorTop: string,
  colorFront: string,
  colorSide: string,
  label: string,
  valueText: string,
) {
  const h = Math.max(4, Math.min(maxH, maxH * ratio));
  const yTop = yBottom - h;
  const depth = 10;

  ctx.fillStyle = colorFront;
  ctx.fillRect(x, yTop, width, h);

  ctx.fillStyle = colorTop;
  ctx.beginPath();
  ctx.moveTo(x, yTop);
  ctx.lineTo(x + depth, yTop - depth * 0.6);
  ctx.lineTo(x + width + depth, yTop - depth * 0.6);
  ctx.lineTo(x + width, yTop);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colorSide;
  ctx.beginPath();
  ctx.moveTo(x + width, yTop);
  ctx.lineTo(x + width + depth, yTop - depth * 0.6);
  ctx.lineTo(x + width + depth, yBottom - depth * 0.6);
  ctx.lineTo(x + width, yBottom);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = "700 12px 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(label, x + width / 2, yBottom + 18);
  ctx.font = '700 11px monospace';
  ctx.fillText(valueText, x + width / 2, yTop - 12);
}

export function drawLabScene(
  canvas: HTMLCanvasElement,
  params: {
    aktivitas: number;
    massa: number;
    ketinggian: number;
    waktu: number;
    slideMode: boolean;
    slideProgress: number;
    wheelAngle: number;
    cartPhaseX: number;
  },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const { aktivitas, massa, ketinggian, waktu, slideMode, slideProgress, wheelAngle, cartPhaseX } =
    params;

  let effH = ketinggian;
  let effV = aktivitas;

  if (slideMode) {
    const g = APP_CONFIG.fisika.g;
    const startEm = massa * g * ketinggian + 0.5 * massa * aktivitas * aktivitas;
    effH = ketinggian * (1 - slideProgress);
    const currentEp = massa * g * effH;
    const currentEk = Math.max(0, startEm - currentEp);
    effV = Math.sqrt((2 * currentEk) / massa);
  }

  const phys = computePhysics(effV, massa, effH, waktu);

  ctx.clearRect(0, 0, W, H);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, '#E0F2FE');
  skyGrad.addColorStop(0.68, '#F8FAFC');
  skyGrad.addColorStop(1, '#DCE7F3');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.moveTo(0, 235);
  ctx.quadraticCurveTo(130, 170, 260, 225);
  ctx.quadraticCurveTo(380, 185, 500, 235);
  ctx.lineTo(500, 265);
  ctx.lineTo(0, 265);
  ctx.closePath();
  ctx.fill();

  const baseFloorY = 260;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, baseFloorY, W, H - baseFloorY);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, baseFloorY, W, 5);

  // Skala mistar ketinggian
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, baseFloorY - 144);
  ctx.lineTo(32, baseFloorY);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '600 10px monospace';
  ctx.textAlign = 'right';
  for (let mMark = 0; mMark <= 12; mMark += 3) {
    const py = baseFloorY - mMark * 12;
    ctx.beginPath();
    ctx.moveTo(27, py);
    ctx.lineTo(37, py);
    ctx.stroke();
    ctx.fillText(`${mMark}m`, 25, py + 3);
  }

  const platY = baseFloorY - effH * 12;
  const startPlatY = baseFloorY - ketinggian * 12;

  if (ketinggian > 0) {
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(55, startPlatY);
    ctx.lineTo(360, baseFloorY);
    ctx.lineTo(55, baseFloorY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(55, startPlatY);
    ctx.lineTo(360, baseFloorY);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#D97706';
    ctx.fillRect(55, baseFloorY - 4, 340, 6);
  }

  let cartX = 165;
  let cartY = platY;
  let rampAngle = 0;

  if (ketinggian > 0) {
    rampAngle = Math.atan2(baseFloorY - startPlatY, 360 - 55);
    if (slideMode) {
      cartX = 85 + slideProgress * 255;
      cartY = startPlatY + (cartX - 55) * Math.tan(rampAngle);
    } else {
      cartX = 95 + Math.sin(cartPhaseX) * 18;
      cartY = startPlatY;
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(55, startPlatY, 130, 10);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(65, startPlatY + 10, 10, baseFloorY - startPlatY - 10);
      ctx.fillRect(165, startPlatY + 10, 10, baseFloorY - startPlatY - 10);
      rampAngle = 0;
    }
  } else {
    cartX = 110 + (cartPhaseX % 220);
    cartY = baseFloorY;
  }

  ctx.save();
  ctx.translate(cartX, cartY);
  ctx.rotate(rampAngle);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, -2, 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const sackScale = 0.8 + (massa / 80) * 0.45;
  ctx.save();
  ctx.translate(0, -18);
  ctx.scale(sackScale, sackScale);
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, -20, -24, 40, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '800 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${massa} kg`, 0, -9);
  ctx.restore();

  ctx.fillStyle = '#0284C7';
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, -28, -20, 56, 12, 4);
  ctx.fill();
  ctx.stroke();

  [-18, 18].forEach((wx) => {
    ctx.save();
    ctx.translate(wx, -7);
    ctx.rotate(wheelAngle);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();
    ctx.restore();
  });

  if (effV > 0.2) {
    const arrowLen = Math.min(60, 14 + effV * 4.5);
    ctx.strokeStyle = '#EA580C';
    ctx.fillStyle = '#EA580C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(32, -16);
    ctx.lineTo(32 + arrowLen, -16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(32 + arrowLen + 7, -16);
    ctx.lineTo(32 + arrowLen - 2, -21);
    ctx.lineTo(32 + arrowLen - 2, -11);
    ctx.closePath();
    ctx.fill();
    ctx.font = '800 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`v=${fmtNum(effV, 1)} m/s`, 32, -26);
  }

  ctx.restore();

  // Panel Grafik Bar Energi 3D
  const panelX = 415;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, panelX, 18, W - panelX - 16, H - 34, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = "800 13px 'Segoe UI', sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('Diagram Energi Real-Time', panelX + 14, 40);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 11px sans-serif';
  ctx.fillText(`Aktivitas: ${getActivityLabel(effV)}`, panelX + 14, 56);

  const maxScale = Math.max(2000, Math.ceil(phys.em / 1000) * 1000);
  const barBaseY = 232;
  const barMaxH = 135;

  draw3DBar(
    ctx,
    panelX + 24,
    barBaseY,
    42,
    barMaxH,
    phys.ep / maxScale,
    '#38BDF8',
    '#0284C7',
    '#0369A1',
    'Ep',
    `${fmtNum(phys.ep, 0)} J`,
  );

  draw3DBar(
    ctx,
    panelX + 96,
    barBaseY,
    42,
    barMaxH,
    phys.ek / maxScale,
    '#FB923C',
    '#EA580C',
    '#C2410C',
    'Ek',
    `${fmtNum(phys.ek, 0)} J`,
  );

  draw3DBar(
    ctx,
    panelX + 168,
    barBaseY,
    42,
    barMaxH,
    phys.em / maxScale,
    '#34D399',
    '#059669',
    '#047857',
    'Em',
    `${fmtNum(phys.em, 0)} J`,
  );

  return phys;
}

export function drawDataChartCanvas(canvas: HTMLCanvasElement | null, records: LabRecord[]) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (!records.length) {
    ctx.fillStyle = '#64748B';
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Belum ada data simulasi. Rekam minimal 3 percobaan di Misi 3.', W / 2, H / 2);
    return;
  }

  const padL = 68;
  const padR = 24;
  const padT = 46;
  const padB = 52;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxVal = Math.max(500, ...records.map((r) => r.em)) * 1.15;

  ctx.fillStyle = '#0F172A';
  ctx.font = "800 14px 'Segoe UI', sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('Grafik Perbandingan Energi Ep, Ek, dan Em (Data Simulasi)', padL, 24);

  const legends = [
    { label: 'Ep (J)', color: '#0284C7' },
    { label: 'Ek (J)', color: '#EA580C' },
    { label: 'Em (J)', color: '#059669' },
  ];
  let lx = W - 230;
  legends.forEach((lg) => {
    ctx.fillStyle = lg.color;
    ctx.fillRect(lx, 13, 12, 12);
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px sans-serif';
    ctx.fillText(lg.label, lx + 16, 23);
    lx += 72;
  });

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#475569';
  ctx.font = '600 11px monospace';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = padT + plotH - (plotH * i) / 4;
    const val = Math.round((maxVal * i) / 4);
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();
    ctx.fillText(`${val}`, padL - 8, y + 4);
  }

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.lineTo(W - padR, padT + plotH);
  ctx.stroke();

  const groupW = plotW / records.length;
  const barW = Math.min(26, (groupW - 18) / 3);

  records.forEach((r, idx) => {
    const cx = padL + idx * groupW + groupW / 2;
    const vals = [
      { v: r.ep, c: '#0284C7' },
      { v: r.ek, c: '#EA580C' },
      { v: r.em, c: '#059669' },
    ];
    vals.forEach((item, bIdx) => {
      const bh = (item.v / maxVal) * plotH;
      const bx = cx - barW * 1.5 + bIdx * (barW + 2);
      const by = padT + plotH - bh;
      ctx.fillStyle = item.c;
      ctx.fillRect(bx, by, barW, bh);
    });

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Perc. ${idx + 1}`, cx, padT + plotH + 18);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 10px monospace';
    ctx.fillText(`v=${r.aktivitas}m/s · h=${r.ketinggian}m`, cx, padT + plotH + 33);
  });
}
