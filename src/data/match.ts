import type { MatchMeta, SportId } from '../types';

export const APP_NAME = 'SeatView';
export const MAX_CART_ITEMS = 8;

export const SPORT_ORDER: SportId[] = ['football', 'basketball', 'volleyball'];

export const MATCHES: Record<SportId, MatchMeta> = {
  football: {
    sport: 'football',
    sportLabel: 'Futbol',
    home: 'Qarabağ FK',
    away: 'Neftçi PFK',
    scoreHint: '0 : 0',
    competition: 'Azərbaycan Kuboku · Final',
    date: '20 Dekabr 2026',
    weekday: 'Bazar',
    time: '20:00',
    venue: 'Bakı Olimpiya Stadionu',
    ribbonText: 'SEATVIEW ARENA   •   QARABAĞ FK vs NEFTÇİ PFK   •   FİNAL 2026   •   ',
  },
  basketball: {
    sport: 'basketball',
    sportLabel: 'Basketbol',
    home: 'Sabah BK',
    away: 'Neftçi İK',
    scoreHint: '78 : 74',
    competition: 'Azərbaycan Basketbol Liqası · Final',
    date: '24 Dekabr 2026',
    weekday: 'Cümə axşamı',
    time: '19:30',
    venue: 'SeatView İdman Arenası',
    ribbonText: 'SEATVIEW ARENA   •   SABAH BK vs NEFTÇİ İK   •   ABL FİNAL SERİYASI   •   ',
  },
  volleyball: {
    sport: 'volleyball',
    sportLabel: 'Voleybol',
    home: 'Azərreyl',
    away: 'Abşeron VK',
    scoreHint: '2 : 1',
    competition: 'Yüksək Liqa · Final Mərhələsi',
    date: '28 Dekabr 2026',
    weekday: 'Bazar ertəsi',
    time: '18:00',
    venue: 'Milli Voleybol Arenası',
    ribbonText: 'SEATVIEW ARENA   •   AZƏRREYL vs ABŞERON VK   •   YÜKSƏK LİQA FİNALI   •   ',
  },
};
