import * as THREE from 'three';
import type { MatchMeta } from '../../types';

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d')! };
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Sürətli 64x64 təkrarlanan incə faktura şablonu (milyon piksel dövrü olmadan <1ms) */
let cachedNoiseCanvas: HTMLCanvasElement | null = null;
function getNoisePattern(ctx: CanvasRenderingContext2D, alpha = 0.06) {
  if (!cachedNoiseCanvas) {
    const { canvas, ctx: nCtx } = makeCanvas(64, 64);
    const img = nCtx.createImageData(64, 64);
    const d = img.data;
    let s = 1337;
    for (let i = 0; i < d.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = s >>> 24;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    nCtx.putImageData(img, 0, 0);
    cachedNoiseCanvas = canvas;
  }
  const pat = ctx.createPattern(cachedNoiseCanvas, 'repeat');
  if (!pat) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  Memari beton teksturu                                              */
/* ------------------------------------------------------------------ */
let cachedConcrete: THREE.CanvasTexture | null = null;
export function getConcreteTexture() {
  if (cachedConcrete) return cachedConcrete;
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#20242c';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  getNoisePattern(ctx, 0.05);
  cachedConcrete = finalizeTexture(canvas, 1, 1, true);
  return cachedConcrete;
}

/* ------------------------------------------------------------------ */
/*  Futbol meydançası: real biçilmiş ot örtüyü                         */
/* ------------------------------------------------------------------ */
let cachedTurf: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } | null = null;
export function getFootballTurfTextures() {
  if (cachedTurf) return cachedTurf;
  const W = 1024;
  const H = 512;
  const { canvas: cMap, ctx } = makeCanvas(W, H);
  const { canvas: cRough, ctx: rCtx } = makeCanvas(256, 128);

  const stripes = 18;
  const sw = W / stripes;
  const rsw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    const even = i % 2 === 0;
    ctx.fillStyle = even ? '#1e4e24' : '#245c2a';
    ctx.fillRect(i * sw, 0, sw + 1, H);
    rCtx.fillStyle = even ? '#d8d8d8' : '#eaeaea';
    rCtx.fillRect(i * rsw, 0, rsw + 1, 128);
  }

  for (let j = 0; j < 10; j++) {
    ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.018)';
    ctx.fillRect(0, (j * H) / 10, W, H / 10);
  }

  const wear = (cx: number) => {
    const g = ctx.createRadialGradient(cx, H / 2, 4, cx, H / 2, 55);
    g.addColorStop(0, 'rgba(92, 82, 48, 0.16)');
    g.addColorStop(1, 'rgba(92, 82, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 60, H / 2 - 60, 120, 120);
  };
  wear(26);
  wear(W - 26);

  getNoisePattern(ctx, 0.045);

  cachedTurf = {
    map: finalizeTexture(cMap, 1, 1, true),
    roughnessMap: finalizeTexture(cRough, 1, 1, false),
  };
  return cachedTurf;
}

/* ------------------------------------------------------------------ */
/*  Basketbol meydançası: laklı ağcaqayın parket + FIBA xətləri         */
/* ------------------------------------------------------------------ */
let cachedBasketball: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } | null = null;
export function getBasketballCourtTextures() {
  if (cachedBasketball) return cachedBasketball;
  const W = 1024;
  const H = 640;
  const pxPerM = W / 34;
  const ox = (W - 28 * pxPerM) / 2;
  const oy = (H - 15 * pxPerM) / 2;
  const cw = 28 * pxPerM;
  const ch = 15 * pxPerM;

  const { canvas: cMap, ctx } = makeCanvas(W, H);
  const { canvas: cRough, ctx: rCtx } = makeCanvas(512, 320);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#172554';
  ctx.fillRect(ox - 8, oy - 8, cw + 16, ch + 16);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, cw, ch);
  ctx.clip();

  const plankH = 8;
  let seed = 9001;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 16) / 65536;
  };
  for (let y = oy; y < oy + ch; y += plankH) {
    let x = ox - rand() * 45;
    while (x < ox + cw) {
      const pw = 36 + rand() * 48;
      const tone = rand();
      const r = Math.round(188 + tone * 26);
      const g = Math.round(142 + tone * 22);
      const b = Math.round(88 + tone * 18);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, pw + 0.5, plankH + 0.5);
      ctx.strokeStyle = 'rgba(85, 52, 22, 0.16)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x, y, pw, plankH);
      x += pw;
    }
  }
  ctx.restore();

  rCtx.fillStyle = '#363636';
  rCtx.fillRect(ox / 2, oy / 2, cw / 2, ch / 2);

  const keyW = 5.8 * pxPerM;
  const keyH = 4.9 * pxPerM;
  ctx.fillStyle = '#13213e';
  ctx.fillRect(ox, H / 2 - keyH / 2, keyW, keyH);
  ctx.fillRect(ox + cw - keyW, H / 2 - keyH / 2, keyW, keyH);
  rCtx.fillStyle = '#555555';
  rCtx.fillRect(ox / 2, (H / 2 - keyH / 2) / 2, keyW / 2, keyH / 2);
  rCtx.fillRect((ox + cw - keyW) / 2, (H / 2 - keyH / 2) / 2, keyW / 2, keyH / 2);

  const centerR = 1.8 * pxPerM;
  ctx.fillStyle = '#13213e';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, centerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 17px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEATVIEW', W / 2, H / 2 - 4);
  ctx.fillStyle = 'rgba(212,161,62,0.9)';
  ctx.font = '600 8px Inter, sans-serif';
  ctx.fillText('ARENA', W / 2, H / 2 + 10);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('SEATVIEW ARENA', W / 2, oy - 24);
  ctx.save();
  ctx.translate(W / 2, oy + ch + 24);
  ctx.rotate(Math.PI);
  ctx.fillText('SEATVIEW ARENA', 0, 0);
  ctx.restore();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(ox, oy, cw, ch);
  ctx.beginPath();
  ctx.moveTo(W / 2, oy);
  ctx.lineTo(W / 2, oy + ch);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, centerR, 0, Math.PI * 2);
  ctx.stroke();

  const drawHalf = (side: -1 | 1) => {
    const baseX = side === -1 ? ox : ox + cw;
    const dir = -side;
    const hoopX = baseX + dir * 1.575 * pxPerM;
    const ftX = baseX + dir * 5.8 * pxPerM;

    ctx.strokeRect(side === -1 ? baseX : baseX - keyW, H / 2 - keyH / 2, keyW, keyH);
    ctx.beginPath();
    ctx.arc(ftX, H / 2, 1.8 * pxPerM, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      hoopX,
      H / 2,
      1.25 * pxPerM,
      dir > 0 ? -Math.PI / 2 : Math.PI / 2,
      dir > 0 ? Math.PI / 2 : Math.PI * 1.5,
    );
    ctx.stroke();

    const cornerY = 0.9 * pxPerM;
    const dy = ch / 2 - cornerY;
    const r3 = 6.75 * pxPerM;
    const dx = Math.sqrt(Math.max(1, r3 * r3 - dy * dy));
    const straightEnd = hoopX + dir * dx;
    const ang = Math.atan2(dy, dx);

    ctx.beginPath();
    ctx.moveTo(baseX, oy + cornerY);
    ctx.lineTo(straightEnd, oy + cornerY);
    ctx.moveTo(baseX, oy + ch - cornerY);
    ctx.lineTo(straightEnd, oy + ch - cornerY);
    ctx.stroke();

    ctx.beginPath();
    if (dir > 0) ctx.arc(hoopX, H / 2, r3, -ang, ang);
    else ctx.arc(hoopX, H / 2, r3, Math.PI - ang, Math.PI + ang);
    ctx.stroke();
  };
  drawHalf(-1);
  drawHalf(1);

  cachedBasketball = {
    map: finalizeTexture(cMap, 1, 1, true),
    roughnessMap: finalizeTexture(cRough, 1, 1, false),
  };
  return cachedBasketball;
}

/* ------------------------------------------------------------------ */
/*  Voleybol meydançası: FIVB Taraflex iki-tonlu sintetik örtük        */
/* ------------------------------------------------------------------ */
let cachedVolleyball: { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } | null = null;
export function getVolleyballCourtTextures() {
  if (cachedVolleyball) return cachedVolleyball;
  const W = 1024;
  const H = 640;
  const pxPerM = W / 26;
  const cw = 18 * pxPerM;
  const ch = 9 * pxPerM;
  const ox = (W - cw) / 2;
  const oy = (H - ch) / 2;

  const { canvas: cMap, ctx } = makeCanvas(W, H);
  const { canvas: cRough, ctx: rCtx } = makeCanvas(256, 160);

  ctx.fillStyle = '#173763';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#c46433';
  ctx.fillRect(ox, oy, cw, ch);
  getNoisePattern(ctx, 0.03);

  rCtx.fillStyle = '#626262';
  rCtx.fillRect(0, 0, 256, 160);
  rCtx.fillStyle = '#525252';
  rCtx.fillRect(ox / 4, oy / 4, cw / 4, ch / 4);

  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.font = '700 15px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEATVIEW VOLLEYBALL ARENA', W / 2, oy - 28);
  ctx.save();
  ctx.translate(W / 2, oy + ch + 28);
  ctx.rotate(Math.PI);
  ctx.fillText('SEATVIEW VOLLEYBALL ARENA', 0, 0);
  ctx.restore();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(ox, oy, cw, ch);
  ctx.beginPath();
  ctx.moveTo(W / 2, oy);
  ctx.lineTo(W / 2, oy + ch);
  ctx.stroke();

  const attackOff = 3 * pxPerM;
  for (const s of [-1, 1]) {
    const ax = W / 2 + s * attackOff;
    ctx.beginPath();
    ctx.moveTo(ax, oy);
    ctx.lineTo(ax, oy + ch);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ax, oy - 1.75 * pxPerM);
    ctx.lineTo(ax, oy);
    ctx.moveTo(ax, oy + ch);
    ctx.lineTo(ax, oy + ch + 1.75 * pxPerM);
    ctx.stroke();
    ctx.restore();
  }

  cachedVolleyball = {
    map: finalizeTexture(cMap, 1, 1, true),
    roughnessMap: finalizeTexture(cRough, 1, 1, false),
  };
  return cachedVolleyball;
}

/* ------------------------------------------------------------------ */
/*  Real kvadrat tor teksturu                                          */
/* ------------------------------------------------------------------ */
let cachedNet: THREE.CanvasTexture | null = null;
export function getNetAlphaTexture() {
  if (cachedNet) return cachedNet;
  const { canvas, ctx } = makeCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 60, 60);
  cachedNet = finalizeTexture(canvas, 1, 1, true);
  return cachedNet;
}

/* ------------------------------------------------------------------ */
/*  Keşlənmiş LED Lentası və Jumbotron Teksturları                     */
/* ------------------------------------------------------------------ */
const ribbonCache = new Map<string, THREE.CanvasTexture>();
export function createRibbonTexture(text: string, accent = '#d4a13e') {
  const key = `${text}|${accent}`;
  const hit = ribbonCache.get(key);
  if (hit) return hit;

  const { canvas, ctx } = makeCanvas(1024, 64);
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#090d18');
  grad.addColorStop(0.5, '#11192e');
  grad.addColorStop(1, '#090d18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 64);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 2, 1024, 2);
  ctx.fillRect(0, 60, 1024, 2);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 22px Inter, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${text}${text}`, 14, 33);

  const tex = finalizeTexture(canvas, 4, 1, true);
  ribbonCache.set(key, tex);
  return tex;
}

const jumbotronCache = new Map<string, THREE.CanvasTexture>();
export function createJumbotronTexture(match: MatchMeta) {
  const hit = jumbotronCache.get(match.sport);
  if (hit) return hit;

  const { canvas, ctx } = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#090e1a');
  grad.addColorStop(1, '#101828');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#d4a13e';
  ctx.fillRect(0, 0, 512, 5);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 12px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SEATVIEW LIVE   •   ${match.competition.toUpperCase()}`, 256, 33);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 26px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(match.home.toUpperCase(), 192, 120);

  ctx.textAlign = 'left';
  ctx.fillText(match.away.toUpperCase(), 320, 120);

  ctx.fillStyle = 'rgba(212,161,62,0.14)';
  ctx.fillRect(206, 84, 100, 60);
  ctx.strokeStyle = 'rgba(212,161,62,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(206, 84, 100, 60);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 32px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.scoreHint, 256, 116);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 13px Inter, sans-serif';
  ctx.fillText(`${match.date}   •   ${match.time}   •   ${match.venue}`, 256, 206);

  const tex = finalizeTexture(canvas, 1, 1, true);
  jumbotronCache.set(match.sport, tex);
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Şəhər binaları üçün gecə pəncərə fasad teksturu (aydın və ciddi)   */
/* ------------------------------------------------------------------ */
let cachedFacade: { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } | null = null;
export function getCityFacadeTextures() {
  if (cachedFacade) return cachedFacade;
  const W = 512;
  const H = 512;
  const { canvas: cMap, ctx } = makeCanvas(W, H);
  const { canvas: cEm, ctx: eCtx } = makeCanvas(W, H);

  // Tünd memari şüşə-polad bina gövdəsi (sol-üst künc dam UV-si üçün tam tünd qalır)
  ctx.fillStyle = '#141c2c';
  ctx.fillRect(0, 0, W, H);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, W, H);

  // Uzaqdan mipmap zamanı itməyən, kəskin ofis/yaşayış pəncərə zolaqları
  const cols = 10;
  const rows = 16;
  const cellW = W / cols;
  const cellH = H / rows;

  // Mərtəbə arası memari beton kəmərlər
  ctx.fillStyle = '#0c121e';
  for (let r = 0; r < rows; r++) {
    ctx.fillRect(0, r * cellH, W, 6);
  }

  let s = 202605;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s >>> 16) / 65536;
  };

  const pal = ['#ffe3a3', '#ffd27d', '#fff1d0', '#cde4ff', '#9ecaff'];

  for (let r = 1; r < rows; r++) {
    // Hər 7-ci mərtəbə sakit texniki mərtəbə
    const floorActivity = r % 7 === 0 ? 0.14 : 0.56 + rand() * 0.24;
    let streak = 0;
    let streakColor = pal[0];
    let streakBright = 0.9;

    for (let c = 0; c < cols; c++) {
      // Sol-üst 2x2 xana dam UV-si (0.02, 0.98) üçün tam qaranlıq saxlanılır
      if (r <= 1 && c <= 1) continue;

      const x = c * cellW + 4;
      const y = r * cellH + 7;
      const ww = cellW - 8;
      const wh = cellH - 11;

      // Qaranlıq şüşə panel əsası
      ctx.fillStyle = '#1b263b';
      ctx.fillRect(x, y, ww, wh);

      let lit = false;
      if (streak > 0) {
        lit = true;
        streak--;
      } else if (rand() < floorActivity) {
        lit = true;
        streak = rand() < 0.6 ? Math.floor(1 + rand() * 3) : 0;
        streakColor = pal[Math.floor(rand() * pal.length)];
        streakBright = 0.68 + rand() * 0.32;
      }

      if (lit) {
        ctx.fillStyle = streakColor;
        ctx.globalAlpha = 0.72 + streakBright * 0.28;
        ctx.fillRect(x + 1, y + 1, ww - 2, wh - 2);
        ctx.globalAlpha = 1;

        eCtx.fillStyle = streakColor;
        eCtx.globalAlpha = streakBright;
        eCtx.fillRect(x + 1, y + 1, ww - 2, wh - 2);
        eCtx.globalAlpha = 1;
      }
    }
  }

  cachedFacade = {
    map: finalizeTexture(cMap, 1, 1, true),
    emissiveMap: finalizeTexture(cEm, 1, 1, true),
  };
  return cachedFacade;
}

/* ------------------------------------------------------------------ */
/*  Gecə şəhər küçələri / məhəllə toru yer teksturu                    */
/* ------------------------------------------------------------------ */
let cachedCityGround: THREE.CanvasTexture | null = null;
export function getCityGroundTexture() {
  if (cachedCityGround) return cachedCityGround;
  const S = 512;
  const { canvas, ctx } = makeCanvas(S, S);

  // Tünd şəhər məhəllə əsası
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, S, S);

  // Asfalt yollar (prospekt və küçələr)
  ctx.fillStyle = '#0d1320';
  ctx.fillRect(0, 0, S, 36);
  ctx.fillRect(0, 0, 36, S);
  ctx.fillRect(0, 256, S, 20);
  ctx.fillRect(256, 0, 20, S);

  // Zərif isti küçə işıq zolaqları
  ctx.strokeStyle = 'rgba(245, 200, 115, 0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 16]);
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(S, 18);
  ctx.moveTo(18, 0);
  ctx.lineTo(18, S);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  ctx.strokeRect(42, 42, 208, 208);
  ctx.strokeRect(282, 42, 224, 208);
  ctx.strokeRect(42, 282, 208, 224);
  ctx.strokeRect(282, 282, 224, 224);

  cachedCityGround = finalizeTexture(canvas, 18, 18, true);
  return cachedCityGround;
}
