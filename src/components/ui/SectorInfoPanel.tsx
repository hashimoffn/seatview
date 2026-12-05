import { useMemo } from 'react';
import { Armchair, Compass, Eye, Layers, MapPin, X } from 'lucide-react';
import { SEAT_MAP, SECTOR_MAP, VENUES } from '../../data/stadium';
import { useStadiumStore } from '../../store/useStadiumStore';
import { formatAZN } from '../../utils/format';

/**
 * Sektor seçildikdə sol tərəfdə açılan tam məlumat pəncərəsi:
 * kateqoriya, yarus, zona, boş/satılmış yer sayı, qiymət aralığı,
 * sıralar üzrə yer və qiymət siyahısı.
 */
export function SectorInfoPanel() {
  const mode = useStadiumStore((s) => s.mode);
  const activeSectorId = useStadiumStore((s) => s.activeSectorId);
  const selectedSeatId = useStadiumStore((s) => s.selectedSeatId);
  const soldSeatIds = useStadiumStore((s) => s.soldSeatIds);
  const { resetView, selectSeat } = useStadiumStore.getState();

  const sector = activeSectorId ? SECTOR_MAP[activeSectorId] : null;

  const stats = useMemo(() => {
    if (!sector) return null;
    const rowsMap = new Map<number, { row: number; price: number; total: number; free: number; bestSeatId: string | null }>();
    let freeTotal = 0;
    let bestOverall: string | null = null;

    // Sıralar üzrə qruplaşdırma
    const byRow = new Map<number, typeof SEAT_MAP[string][]>();
    for (const id of sector.seatIds) {
      const seat = SEAT_MAP[id];
      if (!seat) continue;
      let list = byRow.get(seat.row);
      if (!list) {
        list = [];
        byRow.set(seat.row, list);
      }
      list.push(seat);
    }

    for (let r = 1; r <= sector.rows; r++) {
      const list = byRow.get(r) ?? [];
      const midIdx = (list.length - 1) / 2;
      let free = 0;
      let bestSeatId: string | null = null;
      let bestDist = Infinity;

      list.forEach((seat, idx) => {
        if (!soldSeatIds.has(seat.id)) {
          free++;
          freeTotal++;
          const d = Math.abs(idx - midIdx);
          if (d < bestDist) {
            bestDist = d;
            bestSeatId = seat.id;
          }
        }
      });

      if (!bestOverall && bestSeatId) bestOverall = bestSeatId;
      rowsMap.set(r, {
        row: r,
        price: list[0]?.price ?? sector.priceMin,
        total: list.length,
        free,
        bestSeatId,
      });
    }

    return {
      freeTotal,
      soldTotal: sector.totalSeats - freeTotal,
      ratio: sector.totalSeats ? freeTotal / sector.totalSeats : 0,
      rows: Array.from(rowsMap.values()),
      bestOverall,
    };
  }, [sector, soldSeatIds]);

  // Yalnız sektor seçiləndə göstər (POV-da tam mənzərə üçün gizlənir)
  if (!sector || !stats || mode !== 'sector') return null;

  const match = VENUES[sector.sport].match;

  return (
    <aside
      key={sector.id}
      className={`glass pointer-events-auto absolute animate-slide-up flex-col rounded-2xl p-4 sm:bottom-auto sm:left-4 sm:top-[130px] sm:w-[21rem] sm:max-h-[calc(100%-360px)] ${
        selectedSeatId ? 'hidden md:flex' : 'inset-x-2.5 bottom-2.5 flex max-h-[54vh] sm:inset-x-auto'
      }`}
    >
      {/* Başlıq */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: sector.accent }} />
            <span className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
              {sector.categoryLabel}
            </span>
          </div>
          <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-white">Sektor {sector.code}</h2>
        </div>
        <button
          onClick={resetView}
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
          title="Ümumi Görünüşə Qayıt"
          aria-label="Bağla"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Yarus, zona və arena */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1">
          <Layers className="h-3.5 w-3.5 text-zinc-500" />
          {sector.tierLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <Compass className="h-3.5 w-3.5 text-zinc-500" />
          {sector.zoneName}
        </span>
        <span className="inline-flex items-center gap-1 truncate">
          <MapPin className="h-3.5 w-3.5 text-zinc-500" />
          {match.venue}
        </span>
      </div>

      {/* Əsas göstəricilər */}
      <div className="mt-3.5 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Boş yer</div>
          <div className="mt-0.5 text-base font-bold text-emerald-400">{stats.freeTotal}</div>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Satılıb</div>
          <div className="mt-0.5 text-base font-bold text-zinc-300">{stats.soldTotal}</div>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-2.5 py-2">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Qiymət</div>
          <div className="mt-0.5 text-sm font-bold text-amber-300">
            {sector.priceMin}–{formatAZN(sector.priceMax)}
          </div>
        </div>
      </div>

      {/* Doluluq xətti */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Ümumi tutum: {sector.totalSeats} oturacaq</span>
          <span className="font-medium text-zinc-200">{Math.round(stats.ratio * 100)}% boş</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${stats.ratio * 100}%`, background: sector.accent }}
          />
        </div>
      </div>

      {/* Sıralar üzrə qiymət və boş yerlər */}
      <div className="mt-3.5 flex min-h-0 flex-1 flex-col">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
          <span>Sıralar üzrə ({sector.rows} sıra)</span>
          <span>Qiymət · Boş yer</span>
        </div>
        <div className="scroll-thin flex-1 space-y-1 overflow-y-auto pr-0.5">
          {stats.rows.map((r) => (
            <button
              key={r.row}
              disabled={!r.bestSeatId}
              onClick={() => r.bestSeatId && selectSeat(r.bestSeatId)}
              className="flex w-full items-center justify-between rounded-lg border border-white/[0.04] bg-white/[0.025] px-2.5 py-1.5 text-xs transition hover:border-white/15 hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-zinc-200">
                <Armchair className="h-3.5 w-3.5 text-zinc-500" />
                Sıra {r.row}
              </span>
              <span className="flex items-center gap-2.5">
                <span className="font-semibold text-amber-300">{formatAZN(r.price)}</span>
                <span className={`min-w-[44px] text-right text-[11px] ${r.free > 0 ? 'text-zinc-300' : 'text-zinc-500'}`}>
                  {r.free > 0 ? `${r.free} boş` : 'Dolu'}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Ən yaxşı yerə birbaşa keçid */}
      {stats.bestOverall && (
        <button className="btn-primary mt-3 w-full py-2.5 text-xs" onClick={() => selectSeat(stats.bestOverall!)}>
          <Eye className="h-4 w-4" /> Ən yaxşı boş oturacaqdan bax
        </button>
      )}
    </aside>
  );
}
