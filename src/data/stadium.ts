import type {
  BowlSpec,
  CategoryInfo,
  CategoryKey,
  Seat,
  Sector,
  SportId,
  Vec3,
  VenueData,
} from '../types';
import { MATCHES, SPORT_ORDER } from './match';

export const EYE_HEIGHT = 1.18;

/* ------------------------------------------------------------------ */
/*  Superellipse (dairəvi/oval stadion) riyaziyyatı                    */
/* ------------------------------------------------------------------ */

/** Superellipse üzərində nöqtə: d >= 0 ön kənardan kənara doğru dərinlik */
export function bowlPoint(bowl: BowlSpec, theta: number, d: number): [number, number] {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const p = 2 / bowl.exponent;
  const x = (bowl.innerA + d) * Math.sign(ct) * Math.pow(Math.abs(ct), p);
  const z = (bowl.innerB + d) * Math.sign(st) * Math.pow(Math.abs(st), p);
  return [x, z];
}

/** Superellipse-in kənara yönəlmiş vahid normal vektoru (nx, nz) */
export function bowlOutwardNormal(bowl: BowlSpec, theta: number, d: number): [number, number] {
  const eps = 0.0025;
  const [x1, z1] = bowlPoint(bowl, theta + eps, d);
  const [x0, z0] = bowlPoint(bowl, theta - eps, d);
  const tx = x1 - x0;
  const tz = z1 - z0;
  const len = Math.hypot(tx, tz) || 1;
  return [tz / len, -tx / len];
}

/** Oturacağın meydançaya baxması üçün Y fırlanması (lokal -Z ön, +Z arxa) */
export function bowlSeatRotationY(bowl: BowlSpec, theta: number, d: number): number {
  const [nx, nz] = bowlOutwardNormal(bowl, theta, d);
  return Math.atan2(nx, nz);
}

/* ------------------------------------------------------------------ */
/*  3 idman növü üçün dairəvi stadion parametrləri                     */
/* ------------------------------------------------------------------ */

const BOWL_SPECS: Record<SportId, BowlSpec> = {
  football: {
    innerA: 74,
    innerB: 53,
    exponent: 2.38,
    seatSpacing: 0.92,
    aisleWidth: 2.2,
    wedges: 12,
    tiers: [
      {
        id: 'lower',
        levelCode: 100,
        label: 'Aşağı Yarus',
        rows: 7,
        startD: 0.6,
        rowDepth: 1.05,
        startY: 1.8,
        rowHeight: 0.54,
        camInward: 26,
        camLift: 7.5,
      },
      {
        id: 'upper',
        levelCode: 200,
        label: 'Yuxarı Yarus',
        rows: 6,
        startD: 10.2,
        rowDepth: 1.02,
        startY: 10.2,
        rowHeight: 0.64,
        camInward: 28,
        camLift: 6.5,
      },
    ],
    concourseD: 12.2,
    fasciaY0: 5.7,
    fasciaY1: 10.2,
    outerD: 18.6,
    parapetY: 17.4,
    roofInnerD: 2.0,
    roofOuterD: 22.8,
    roofInnerY: 26.5,
    roofOuterY: 21.5,
    indoor: false,
    fieldHalfX: 52.5,
    fieldHalfZ: 34,
    focusPoint: [0, 0.8, 0],
    orbitPosition: [108, 94, 142],
    introPosition: [175, 138, 225],
    orbitTarget: [0, 4, 0],
    orbitLimits: { min: 52, max: 340 },
    sectorLimits: { min: 7, max: 95 },
  },
  basketball: {
    innerA: 23.5,
    innerB: 17.5,
    exponent: 2.15,
    seatSpacing: 0.74,
    aisleWidth: 1.25,
    wedges: 12,
    tiers: [
      {
        id: 'lower',
        levelCode: 100,
        label: 'Aşağı Yarus',
        rows: 8,
        startD: 0.45,
        rowDepth: 0.9,
        startY: 0.9,
        rowHeight: 0.45,
        camInward: 11.2,
        camLift: 4.2,
      },
      {
        id: 'upper',
        levelCode: 200,
        label: 'Yuxarı Yarus',
        rows: 7,
        startD: 8.6,
        rowDepth: 0.88,
        startY: 7.4,
        rowHeight: 0.56,
        camInward: 12.0,
        camLift: 3.4,
      },
    ],
    concourseD: 10.0,
    fasciaY0: 4.25,
    fasciaY1: 7.25,
    outerD: 15.8,
    parapetY: 13.0,
    roofInnerD: 1.8,
    roofOuterD: 18.2,
    roofInnerY: 19.2,
    roofOuterY: 15.4,
    indoor: true,
    fieldHalfX: 14,
    fieldHalfZ: 7.5,
    focusPoint: [0, 1.0, 0],
    orbitPosition: [39, 38, 52],
    introPosition: [62, 56, 82],
    orbitTarget: [0, 3, 0],
    orbitLimits: { min: 18, max: 140 },
    sectorLimits: { min: 4.5, max: 45 },
  },
  volleyball: {
    innerA: 20.0,
    innerB: 15.5,
    exponent: 2.08,
    seatSpacing: 0.74,
    aisleWidth: 1.15,
    wedges: 12,
    tiers: [
      {
        id: 'lower',
        levelCode: 100,
        label: 'Aşağı Yarus',
        rows: 7,
        startD: 0.45,
        rowDepth: 0.88,
        startY: 0.9,
        rowHeight: 0.46,
        camInward: 9.8,
        camLift: 3.8,
      },
      {
        id: 'upper',
        levelCode: 200,
        label: 'Yuxarı Yarus',
        rows: 6,
        startD: 7.6,
        rowDepth: 0.86,
        startY: 6.7,
        rowHeight: 0.56,
        camInward: 10.6,
        camLift: 3.0,
      },
    ],
    concourseD: 8.8,
    fasciaY0: 3.85,
    fasciaY1: 6.55,
    outerD: 13.8,
    parapetY: 11.6,
    roofInnerD: 1.5,
    roofOuterD: 16.0,
    roofInnerY: 17.2,
    roofOuterY: 13.8,
    indoor: true,
    fieldHalfX: 9,
    fieldHalfZ: 4.5,
    focusPoint: [0, 1.4, 0],
    orbitPosition: [34, 33, 46],
    introPosition: [54, 48, 72],
    orbitTarget: [0, 2.5, 0],
    orbitLimits: { min: 15, max: 125 },
    sectorLimits: { min: 4, max: 40 },
  },
};

/* ------------------------------------------------------------------ */
/*  Qiymət kateqoriyaları                                              */
/* ------------------------------------------------------------------ */

const CATEGORY_MAP: Record<SportId, Record<CategoryKey, CategoryInfo>> = {
  football: {
    vip: { label: 'VIP Tribuna', priceMin: 75, priceMax: 120, accent: '#d4a13e', soldRatio: 0.46 },
    central: { label: 'Mərkəzi Aşağı', priceMin: 40, priceMax: 65, accent: '#3b82f6', soldRatio: 0.42 },
    end: { label: 'Qapı Arxası', priceMin: 20, priceMax: 35, accent: '#64748b', soldRatio: 0.48 },
    upperCentral: { label: 'Üst Mərkəz', priceMin: 25, priceMax: 45, accent: '#38bdf8', soldRatio: 0.35 },
    upper: { label: 'Üst Sektor', priceMin: 15, priceMax: 25, accent: '#64748b', soldRatio: 0.32 },
  },
  basketball: {
    vip: { label: 'Courtside VIP', priceMin: 60, priceMax: 95, accent: '#d4a13e', soldRatio: 0.5 },
    central: { label: 'Mərkəzi Aşağı', priceMin: 35, priceMax: 55, accent: '#3b82f6', soldRatio: 0.42 },
    end: { label: 'Səbət Arxası', priceMin: 20, priceMax: 30, accent: '#64748b', soldRatio: 0.4 },
    upperCentral: { label: 'Üst Mərkəz', priceMin: 20, priceMax: 35, accent: '#38bdf8', soldRatio: 0.34 },
    upper: { label: 'Üst Sektor', priceMin: 12, priceMax: 20, accent: '#64748b', soldRatio: 0.3 },
  },
  volleyball: {
    vip: { label: 'VIP Tribuna', priceMin: 45, priceMax: 75, accent: '#d4a13e', soldRatio: 0.44 },
    central: { label: 'Mərkəzi Aşağı', priceMin: 25, priceMax: 40, accent: '#3b82f6', soldRatio: 0.38 },
    end: { label: 'Meydança Arxası', priceMin: 15, priceMax: 25, accent: '#64748b', soldRatio: 0.36 },
    upperCentral: { label: 'Üst Mərkəz', priceMin: 15, priceMax: 25, accent: '#38bdf8', soldRatio: 0.32 },
    upper: { label: 'Üst Sektor', priceMin: 10, priceMax: 18, accent: '#64748b', soldRatio: 0.28 },
  },
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function zoneNameForAngle(thetaMid: number): string {
  const deg = (((thetaMid * 180) / Math.PI) % 360 + 360) % 360;
  if (deg >= 45 && deg < 135) return 'Cənub Zonası';
  if (deg >= 135 && deg < 225) return 'Qərb Zonası';
  if (deg >= 225 && deg < 315) return 'Şimal Zonası';
  return 'Şərq Zonası';
}

function categoryForWedge(wedgeIndex: number, tier: 'lower' | 'upper'): CategoryKey {
  // 12 simmetrik sektor (0° başlayır):
  // 2,3 = Cənub mərkəz (60..120°), 8,9 = Şimal mərkəz (240..300°)
  // 1,4,7,10 = yan künclər, 0,5,6,11 = qapı/səbət arxası
  const isSidelineCenter = wedgeIndex === 2 || wedgeIndex === 3 || wedgeIndex === 8 || wedgeIndex === 9;
  const isSidelineFlank = wedgeIndex === 1 || wedgeIndex === 4 || wedgeIndex === 7 || wedgeIndex === 10;
  if (tier === 'lower') {
    if (isSidelineCenter) return 'vip';
    if (isSidelineFlank) return 'central';
    return 'end';
  }
  if (isSidelineCenter || isSidelineFlank) return 'upperCentral';
  return 'upper';
}

/** Verilmiş qövs üzrə bərabər qövs uzunluğu ilə oturacaq bucaqlarını hesablayır */
function sampleArcThetas(
  bowl: BowlSpec,
  thetaStart: number,
  thetaEnd: number,
  d: number,
  aisleWidth: number,
  seatSpacing: number,
): number[] {
  const STEPS = 32;
  const thetas: number[] = [];
  const cumLen: number[] = [0];
  let [px, pz] = bowlPoint(bowl, thetaStart, d);
  thetas.push(thetaStart);

  for (let i = 1; i <= STEPS; i++) {
    const t = thetaStart + ((thetaEnd - thetaStart) * i) / STEPS;
    const [x, z] = bowlPoint(bowl, t, d);
    cumLen.push(cumLen[i - 1] + Math.hypot(x - px, z - pz));
    thetas.push(t);
    px = x;
    pz = z;
  }

  const totalLen = cumLen[STEPS];
  const usable = totalLen - aisleWidth;
  if (usable < seatSpacing) return [(thetaStart + thetaEnd) / 2];

  const count = Math.max(1, Math.floor(usable / seatSpacing));
  const startS = (totalLen - (count - 1) * seatSpacing) / 2;
  const out: number[] = [];
  let cursor = 0;

  for (let k = 0; k < count; k++) {
    const targetS = startS + k * seatSpacing;
    while (cursor < STEPS - 1 && cumLen[cursor + 1] < targetS) cursor++;
    const segLen = cumLen[cursor + 1] - cumLen[cursor] || 1;
    const f = (targetS - cumLen[cursor]) / segLen;
    out.push(thetas[cursor] + (thetas[cursor + 1] - thetas[cursor]) * f);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Stadion generatoru                                                 */
/* ------------------------------------------------------------------ */

function buildVenue(sport: SportId, seed: number): VenueData {
  const bowl = BOWL_SPECS[sport];
  const match = MATCHES[sport];
  const categories = CATEGORY_MAP[sport];
  const rand = mulberry32(seed);
  const sectors: Sector[] = [];
  const seats: Seat[] = [];

  const stepAngle = (Math.PI * 2) / bowl.wedges;

  for (const tier of bowl.tiers) {
    for (let w = 0; w < bowl.wedges; w++) {
      const thetaStart = w * stepAngle;
      const thetaEnd = thetaStart + stepAngle;
      const thetaMid = (thetaStart + thetaEnd) / 2;
      const code = String(tier.levelCode + w + 1);
      const sectorId = `${sport}:${code}`;
      const cat = categoryForWedge(w, tier.id);
      const info = categories[cat];
      const seatIds: string[] = [];

      let pMin = Infinity;
      let pMax = 0;

      for (let r = 0; r < tier.rows; r++) {
        const d = tier.startD + r * tier.rowDepth + tier.rowDepth * 0.48;
        const y = tier.startY + r * tier.rowHeight;
        const frac = tier.rows > 1 ? r / (tier.rows - 1) : 0;
        const rawPrice = info.priceMax - (info.priceMax - info.priceMin) * frac;
        const price = Math.max(info.priceMin, Math.round(rawPrice / 5) * 5);
        pMin = Math.min(pMin, price);
        pMax = Math.max(pMax, price);

        const soldChance = info.soldRatio * (r < 3 ? 1.2 : 0.88);
        const seatThetas = sampleArcThetas(bowl, thetaStart, thetaEnd, d, bowl.aisleWidth, bowl.seatSpacing);

        seatThetas.forEach((th, idx) => {
          const [x, z] = bowlPoint(bowl, th, d);
          const rotY = bowlSeatRotationY(bowl, th, d);
          const id = `${sectorId}-${r + 1}-${idx + 1}`;
          seats.push({
            id,
            sport,
            sectorId,
            row: r + 1,
            number: idx + 1,
            price,
            position: [x, y, z],
            rotationY: rotY,
            eye: [x, y + EYE_HEIGHT, z],
            initiallySold: rand() < soldChance,
          });
          seatIds.push(id);
        });
      }

      const dStart = tier.startD;
      const dEnd = tier.startD + tier.rows * tier.rowDepth;
      const dMid = (dStart + dEnd) / 2;
      const yStart = tier.startY;
      const yEnd = tier.startY + (tier.rows - 1) * tier.rowHeight;
      const yMid = (yStart + yEnd) / 2;

      const [cx, cz] = bowlPoint(bowl, thetaMid, dMid);
      const [lx, lz] = bowlPoint(bowl, thetaMid, dMid + 1.2);
      const [fx, fz] = bowlPoint(bowl, thetaMid, dStart);
      const [nx, nz] = bowlOutwardNormal(bowl, thetaMid, dStart);

      const cameraPosition: Vec3 = [fx - nx * tier.camInward, yMid + tier.camLift, fz - nz * tier.camInward];
      const cameraTarget: Vec3 = [cx, yMid + 0.5, cz];

      sectors.push({
        id: sectorId,
        sport,
        code,
        name: `Sektor ${code} · ${info.label}`,
        tier: tier.id,
        tierLabel: tier.label,
        category: cat,
        categoryLabel: info.label,
        accent: info.accent,
        zoneName: zoneNameForAngle(thetaMid),
        rows: tier.rows,
        totalSeats: seatIds.length,
        priceMin: pMin,
        priceMax: pMax,
        thetaStart,
        thetaEnd,
        dStart,
        dEnd,
        yStart,
        yEnd,
        seatIds,
        center: [cx, yMid, cz],
        labelPosition: [lx, yEnd + (sport === 'football' ? 3.5 : 2.1), lz],
        cameraPosition,
        cameraTarget,
      });
    }
  }

  return { sport, match, bowl, sectors, seats };
}

export const VENUES: Record<SportId, VenueData> = {
  football: buildVenue('football', 20261220),
  basketball: buildVenue('basketball', 20261224),
  volleyball: buildVenue('volleyball', 20261228),
};

export const ALL_SECTORS: Sector[] = SPORT_ORDER.flatMap((s) => VENUES[s].sectors);
export const ALL_SEATS: Seat[] = SPORT_ORDER.flatMap((s) => VENUES[s].seats);
export const SECTOR_MAP: Record<string, Sector> = Object.fromEntries(ALL_SECTORS.map((s) => [s.id, s]));
export const SEAT_MAP: Record<string, Seat> = Object.fromEntries(ALL_SEATS.map((s) => [s.id, s]));
export const INITIAL_SOLD: ReadonlySet<string> = new Set(
  ALL_SEATS.filter((s) => s.initiallySold).map((s) => s.id),
);

/** Oturacaqdan oyun sahəsinin kənarına və mərkəzə məsafə */
export function seatViewStats(seat: Seat) {
  const { fieldHalfX, fieldHalfZ } = VENUES[seat.sport].bowl;
  const [x, , z] = seat.position;
  const dx = Math.max(Math.abs(x) - fieldHalfX, 0);
  const dz = Math.max(Math.abs(z) - fieldHalfZ, 0);
  return {
    toPitch: Math.hypot(dx, dz),
    toCenter: Math.hypot(x, z),
    eyeHeight: seat.eye[1],
  };
}
