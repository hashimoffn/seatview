export type Vec3 = [number, number, number];

export type SportId = 'football' | 'basketball' | 'volleyball';

export type CategoryKey = 'vip' | 'central' | 'end' | 'upperCentral' | 'upper';

/** 3 əsas kamera rejimi */
export type CameraMode = 'orbit' | 'sector' | 'pov';

export interface CategoryInfo {
  label: string;
  priceMin: number;
  priceMax: number;
  accent: string;
  soldRatio: number;
}

export interface TierSpec {
  id: 'lower' | 'upper';
  levelCode: 100 | 200;
  label: string;
  rows: number;
  startD: number;
  rowDepth: number;
  startY: number;
  rowHeight: number;
  camInward: number;
  camLift: number;
}

export interface BowlSpec {
  innerA: number;
  innerB: number;
  exponent: number;
  seatSpacing: number;
  aisleWidth: number;
  wedges: number;
  tiers: [TierSpec, TierSpec];
  concourseD: number;
  fasciaY0: number;
  fasciaY1: number;
  outerD: number;
  parapetY: number;
  roofInnerD: number;
  roofOuterD: number;
  roofInnerY: number;
  roofOuterY: number;
  indoor: boolean;
  /** Sahənin yarı-ölçüləri (məsafə hesabı üçün) */
  fieldHalfX: number;
  fieldHalfZ: number;
  focusPoint: Vec3;
  orbitPosition: Vec3;
  introPosition: Vec3;
  orbitTarget: Vec3;
  orbitLimits: { min: number; max: number };
  sectorLimits: { min: number; max: number };
}

export interface MatchMeta {
  sport: SportId;
  sportLabel: string;
  home: string;
  away: string;
  scoreHint: string;
  competition: string;
  date: string;
  weekday: string;
  time: string;
  venue: string;
  ribbonText: string;
}

export interface Sector {
  id: string;
  sport: SportId;
  code: string;
  name: string;
  tier: 'lower' | 'upper';
  tierLabel: string;
  category: CategoryKey;
  categoryLabel: string;
  accent: string;
  zoneName: string;
  rows: number;
  totalSeats: number;
  priceMin: number;
  priceMax: number;
  /** Superellipse bucaq və dərinlik aralığı (highlight mesh üçün) */
  thetaStart: number;
  thetaEnd: number;
  dStart: number;
  dEnd: number;
  yStart: number;
  yEnd: number;
  seatIds: string[];
  center: Vec3;
  labelPosition: Vec3;
  cameraPosition: Vec3;
  cameraTarget: Vec3;
}

export interface Seat {
  id: string;
  sport: SportId;
  sectorId: string;
  row: number;
  number: number;
  price: number;
  position: Vec3;
  rotationY: number;
  /** Göz səviyyəsi: (x, y + 1.18m, z) */
  eye: Vec3;
  initiallySold: boolean;
}

export interface VenueData {
  sport: SportId;
  match: MatchMeta;
  bowl: BowlSpec;
  sectors: Sector[];
  seats: Seat[];
}

export interface CartItem {
  seatId: string;
  sport: SportId;
  sportLabel: string;
  matchTitle: string;
  matchDate: string;
  venue: string;
  sectorId: string;
  sectorCode: string;
  sectorName: string;
  tierLabel: string;
  row: number;
  number: number;
  price: number;
}

export interface Ticket extends CartItem {
  ticketId: string;
  qrPayload: string;
}

export interface Order {
  id: string;
  tickets: Ticket[];
  total: number;
  createdAt: string;
}

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}
