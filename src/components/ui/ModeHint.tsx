import { ChevronRight } from 'lucide-react';
import { SEAT_MAP, SECTOR_MAP } from '../../data/stadium';
import { useStadiumStore } from '../../store/useStadiumStore';

/**
 * Yalnız sektor və ya oturacaq baxışında görünən minimal naviqasiya yolu.
 * Sayta ilk daxil olduqda (orbit rejimində) ekranı tam təmiz saxlayır.
 */
export function ModeHint() {
  const mode = useStadiumStore((s) => s.mode);
  const activeSectorId = useStadiumStore((s) => s.activeSectorId);
  const selectedSeatId = useStadiumStore((s) => s.selectedSeatId);
  const resetView = useStadiumStore((s) => s.resetView);
  const backToSector = useStadiumStore((s) => s.backToSector);

  if (mode === 'orbit') return null;

  const sector = activeSectorId ? SECTOR_MAP[activeSectorId] : null;
  const seat = selectedSeatId ? SEAT_MAP[selectedSeatId] : null;

  return (
    <nav className="glass pointer-events-auto absolute left-2.5 top-[130px] flex max-w-[calc(100%-20px)] items-center gap-1 overflow-hidden rounded-full px-3 py-1.5 text-xs md:left-4 md:top-[84px]">
      <button
        onClick={resetView}
        className="shrink-0 rounded-full px-2 py-0.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
      >
        Stadion
      </button>
      {sector && (
        <>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
          <button
            onClick={backToSector}
            className={`truncate rounded-full px-2 py-0.5 transition hover:bg-white/10 ${
              mode === 'sector' ? 'font-medium text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Sektor {sector.code}
          </button>
        </>
      )}
      {seat && (
        <>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
          <span className="shrink-0 px-2 py-0.5 font-medium text-amber-300">
            Sıra {seat.row}, Yer {seat.number}
          </span>
        </>
      )}
    </nav>
  );
}
