import { create } from 'zustand';
import { INITIAL_SOLD, SEAT_MAP, SECTOR_MAP, VENUES } from '../data/stadium';
import { MAX_CART_ITEMS } from '../data/match';
import type { CameraMode, CartItem, Order, SportId, Toast, ToastType } from '../types';

let toastSeq = 0;

interface StadiumState {
  /* --- Aktiv arena & kamera --- */
  sport: SportId;
  mode: CameraMode;
  activeSectorId: string | null;
  selectedSeatId: string | null;
  hoveredSectorId: string | null;

  /* --- Bilet & səbət --- */
  soldSeatIds: Set<string>;
  cart: CartItem[];
  cartOpen: boolean;
  isProcessing: boolean;
  order: Order | null;

  /* --- Bildirişlər --- */
  toasts: Toast[];

  /* --- Hərəkətlər --- */
  setSport: (sport: SportId) => void;
  hoverSector: (id: string | null) => void;
  enterSector: (id: string) => void;
  selectSeat: (id: string) => void;
  viewFromSeat: () => void;
  backToSector: () => void;
  goBack: () => void;
  resetView: () => void;
  clearSelection: () => void;

  addToCart: (seatId: string) => void;
  removeFromCart: (seatId: string) => void;
  clearCart: () => void;
  setCartOpen: (open: boolean) => void;
  checkout: () => Promise<void>;
  closeOrder: () => void;

  pushToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: number) => void;
}

export const useStadiumStore = create<StadiumState>()((set, get) => ({
  sport: 'football',
  mode: 'orbit',
  activeSectorId: null,
  selectedSeatId: null,
  hoveredSectorId: null,

  soldSeatIds: new Set(INITIAL_SOLD),
  cart: [],
  cartOpen: false,
  isProcessing: false,
  order: null,

  toasts: [],

  /* ---------------- Arena seçimi ---------------- */
  setSport: (sport) => {
    if (get().sport === sport) return;
    set({
      sport,
      mode: 'orbit',
      activeSectorId: null,
      selectedSeatId: null,
      hoveredSectorId: null,
    });
  },

  /* ---------------- Naviqasiya ---------------- */
  hoverSector: (id) => {
    if (get().hoveredSectorId !== id) set({ hoveredSectorId: id });
  },

  enterSector: (id) => {
    const sector = SECTOR_MAP[id];
    if (!sector) return;
    set({
      sport: sector.sport,
      mode: 'sector',
      activeSectorId: id,
      selectedSeatId: null,
      hoveredSectorId: null,
    });
  },

  selectSeat: (id) => {
    const seat = SEAT_MAP[id];
    if (!seat) return;
    if (get().soldSeatIds.has(id)) {
      get().pushToast('Bu oturacaq artıq satılıb.', 'error');
      return;
    }
    set({
      sport: seat.sport,
      selectedSeatId: id,
      activeSectorId: seat.sectorId,
      mode: 'pov',
      hoveredSectorId: null,
    });
  },

  viewFromSeat: () => {
    if (get().selectedSeatId) set({ mode: 'pov' });
  },

  backToSector: () => {
    if (get().activeSectorId) set({ mode: 'sector' });
  },

  goBack: () => {
    const { mode } = get();
    if (mode === 'pov') set({ mode: 'sector' });
    else if (mode === 'sector') get().resetView();
  },

  resetView: () =>
    set({ mode: 'orbit', activeSectorId: null, selectedSeatId: null, hoveredSectorId: null }),

  clearSelection: () =>
    set((s) => ({ selectedSeatId: null, mode: s.mode === 'pov' ? 'sector' : s.mode })),

  /* ---------------- Səbət ---------------- */
  addToCart: (seatId) => {
    const { cart, soldSeatIds, pushToast } = get();
    const seat = SEAT_MAP[seatId];
    if (!seat) return;
    if (soldSeatIds.has(seatId)) return pushToast('Bu oturacaq artıq satılıb.', 'error');
    if (cart.some((c) => c.seatId === seatId)) return pushToast('Bu bilet artıq səbətdədir.', 'info');
    if (cart.length >= MAX_CART_ITEMS)
      return pushToast(`Bir sifarişdə maksimum ${MAX_CART_ITEMS} bilet ala bilərsiniz.`, 'error');

    const sector = SECTOR_MAP[seat.sectorId];
    const match = VENUES[seat.sport].match;
    set({
      cart: [
        ...cart,
        {
          seatId,
          sport: seat.sport,
          sportLabel: match.sportLabel,
          matchTitle: `${match.home} vs ${match.away}`,
          matchDate: `${match.date} · ${match.time}`,
          venue: match.venue,
          sectorId: sector.id,
          sectorCode: sector.code,
          sectorName: sector.name,
          tierLabel: sector.tierLabel,
          row: seat.row,
          number: seat.number,
          price: seat.price,
        },
      ],
    });
    pushToast(`Səbətə əlavə edildi: Sektor ${sector.code}, Sıra ${seat.row}, Yer ${seat.number}`, 'success');
  },

  removeFromCart: (seatId) => set((s) => ({ cart: s.cart.filter((c) => c.seatId !== seatId) })),

  clearCart: () => set({ cart: [] }),

  setCartOpen: (open) => set({ cartOpen: open }),

  checkout: async () => {
    const { cart, isProcessing } = get();
    if (!cart.length || isProcessing) return;
    set({ isProcessing: true });

    await new Promise((r) => setTimeout(r, 1400));

    const orderId = `SV-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const tickets = cart.map((item, i) => {
      const ticketId = `${orderId}-${String(i + 1).padStart(2, '0')}`;
      return {
        ...item,
        ticketId,
        qrPayload: JSON.stringify({
          app: 'SeatView',
          t: ticketId,
          sp: item.sport,
          m: item.matchTitle,
          d: item.matchDate,
          s: item.sectorCode,
          r: item.row,
          n: item.number,
        }),
      };
    });

    const sold = new Set(get().soldSeatIds);
    cart.forEach((c) => sold.add(c.seatId));
    const total = cart.reduce((sum, c) => sum + c.price, 0);

    set((s) => {
      const selectedPurchased = !!s.selectedSeatId && sold.has(s.selectedSeatId);
      return {
        isProcessing: false,
        soldSeatIds: sold,
        cart: [],
        cartOpen: false,
        order: { id: orderId, tickets, total, createdAt: new Date().toLocaleString('az-AZ') },
        selectedSeatId: selectedPurchased ? null : s.selectedSeatId,
        mode: selectedPurchased && s.mode === 'pov' ? 'sector' : s.mode,
      };
    });
    get().pushToast('Ödəniş uğurla tamamlandı! Elektron biletləriniz hazırdır.', 'success');
  },

  closeOrder: () => set({ order: null }),

  /* ---------------- Bildirişlər ---------------- */
  pushToast: (message, type = 'info') => {
    const id = ++toastSeq;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, type }] }));
    setTimeout(() => get().dismissToast(id), 3200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
