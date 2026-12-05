import { Armchair, ArrowLeft, Eye, Ruler, ShoppingBag, Trash2, X } from 'lucide-react';
import { SEAT_MAP, SECTOR_MAP, seatViewStats } from '../../data/stadium';
import { useStadiumStore } from '../../store/useStadiumStore';
import { formatAZN, formatMeters } from '../../utils/format';

/** Seçilmiş oturacağın məlumat kartı */
export function SeatInfoCard() {
  const selectedSeatId = useStadiumStore((s) => s.selectedSeatId);
  const mode = useStadiumStore((s) => s.mode);
  const inCart = useStadiumStore((s) => s.cart.some((c) => c.seatId === s.selectedSeatId));
  const { viewFromSeat, backToSector, addToCart, removeFromCart, clearSelection } = useStadiumStore.getState();

  if (!selectedSeatId) return null;
  const seat = SEAT_MAP[selectedSeatId];
  if (!seat) return null;
  const sector = SECTOR_MAP[seat.sectorId];
  const stats = seatViewStats(seat);

  return (
    <aside
      key={seat.id}
      className="glass pointer-events-auto absolute inset-x-2.5 bottom-2.5 animate-slide-up rounded-2xl p-4 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[22.5rem]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: sector.accent }} />
            <span className="truncate text-[11px] font-medium text-zinc-400">
              {sector.tierLabel} · {sector.categoryLabel}
            </span>
          </div>
          <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-white">Sektor {sector.code}</h2>
        </div>
        <button
          onClick={clearSelection}
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Bağla"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3.5 grid grid-cols-3 gap-2">
        {[
          { label: 'Sıra', value: seat.row },
          { label: 'Oturacaq', value: seat.number },
          { label: 'Qiymət', value: formatAZN(seat.price), accent: true },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">{item.label}</div>
            <div className={`mt-0.5 text-base font-bold ${item.accent ? 'text-amber-300' : 'text-zinc-100'}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-4 text-[11px] text-zinc-400">
        <span className="flex items-center gap-1.5">
          <Ruler className="h-3.5 w-3.5 text-zinc-500" /> Meydançaya: {formatMeters(stats.toPitch)}
        </span>
        <span className="flex items-center gap-1.5">
          <Armchair className="h-3.5 w-3.5 text-zinc-500" /> Göz səviyyəsi: {formatMeters(stats.eyeHeight)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {mode === 'pov' ? (
          <button className="btn-ghost" onClick={backToSector}>
            <ArrowLeft className="h-4 w-4" /> Sektora Qayıt
          </button>
        ) : (
          <button className="btn-ghost" onClick={viewFromSeat}>
            <Eye className="h-4 w-4" /> Oturacaqdan Bax
          </button>
        )}
        {inCart ? (
          <button
            className="btn-ghost border-rose-500/30 text-rose-300 hover:bg-rose-500/10"
            onClick={() => removeFromCart(seat.id)}
          >
            <Trash2 className="h-4 w-4" /> Səbətdən Çıxar
          </button>
        ) : (
          <button className="btn-primary" onClick={() => addToCart(seat.id)}>
            <ShoppingBag className="h-4 w-4" /> Səbətə Əlavə Et
          </button>
        )}
      </div>
    </aside>
  );
}
