import { CalendarDays, Clock, RotateCcw, ShoppingBag } from 'lucide-react';
import { APP_NAME, MATCHES, SPORT_ORDER } from '../../data/match';
import { useStadiumStore } from '../../store/useStadiumStore';
import { formatAZN } from '../../utils/format';
import type { SportId } from '../../types';

/** SeatView memari loqo işarəsi */
function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
      <ellipse cx="16" cy="16" rx="12" ry="8.5" stroke="currentColor" strokeWidth="2" opacity="0.9" />
      <ellipse cx="16" cy="16" rx="6.5" ry="4.2" stroke="#d4a13e" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="1.8" fill="currentColor" />
    </svg>
  );
}

/** Minimalist idman nişanları */
function SportIcon({ sport, className = 'h-3.5 w-3.5' }: { sport: SportId; className?: string }) {
  if (sport === 'football') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9.5" />
        <polygon points="12,7.5 16,10.5 14.5,15.2 9.5,15.2 8,10.5" />
      </svg>
    );
  }
  if (sport === 'basketball') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M2.5 12h19M12 2.5v19M5.5 5.5c3.5 3.5 3.5 9.5 0 13M18.5 5.5c-3.5 3.5-3.5 9.5 0 13" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 12c0-4.5 2.5-8 6-9M12 12c-4 2.2-7.8 2-9.2-1M12 12c3.2 2.8 4.2 6.5 2.4 9.2" />
    </svg>
  );
}

function SportSwitcher({ compact = false }: { compact?: boolean }) {
  const sport = useStadiumStore((s) => s.sport);
  const setSport = useStadiumStore((s) => s.setSport);

  return (
    <div
      className={`inline-flex items-center rounded-xl border border-white/[0.08] bg-white/[0.03] p-1 ${
        compact ? 'w-full justify-between' : ''
      }`}
      role="tablist"
      aria-label="Stadion seçimi"
    >
      {SPORT_ORDER.map((id) => {
        const active = sport === id;
        return (
          <button
            key={id}
            role="tab"
            aria-selected={active}
            onClick={() => setSport(id)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              active
                ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
            }`}
          >
            <SportIcon sport={id} />
            <span>{MATCHES[id].sportLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

export function TopBar() {
  const sport = useStadiumStore((s) => s.sport);
  const mode = useStadiumStore((s) => s.mode);
  const cart = useStadiumStore((s) => s.cart);
  const cartOpen = useStadiumStore((s) => s.cartOpen);
  const resetView = useStadiumStore((s) => s.resetView);
  const setCartOpen = useStadiumStore((s) => s.setCartOpen);

  const match = MATCHES[sport];
  const total = cart.reduce((sum, c) => sum + c.price, 0);

  return (
    <>
      <header className="glass pointer-events-auto absolute left-2.5 right-2.5 top-2.5 flex items-center gap-3 rounded-2xl px-3.5 py-2.5 sm:left-4 sm:right-4 sm:top-4 sm:px-5">
        {/* Brend: SeatView */}
        <button
          onClick={resetView}
          className="flex shrink-0 items-center gap-2.5 text-left transition hover:opacity-90"
          title="Ümumi görünüşə qayıt"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-100">
            <BrandMark />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-white sm:text-base">{APP_NAME}</div>
            <div className="hidden text-[10px] font-medium tracking-wide text-zinc-400 sm:block">
              {match.venue}
            </div>
          </div>
        </button>

        <div className="hidden h-7 w-px bg-white/10 lg:block" />

        {/* Aktiv matç məlumatı */}
        <div className="hidden min-w-0 flex-1 lg:block">
          <div className="truncate text-sm font-semibold text-zinc-100">
            {match.home} <span className="font-normal text-zinc-500">vs</span> {match.away}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-zinc-400">
            <span className="truncate">{match.competition}</span>
            <span className="hidden items-center gap-1 xl:inline-flex">
              <CalendarDays className="h-3 w-3 text-zinc-500" />
              {match.date}
            </span>
            <span className="hidden items-center gap-1 xl:inline-flex">
              <Clock className="h-3 w-3 text-zinc-500" />
              {match.time}
            </span>
          </div>
        </div>

        {/* Stadion / İdman növü seçimi (masaüstü) */}
        <div className="mx-auto hidden md:block lg:mx-0">
          <SportSwitcher />
        </div>

        {/* Sağ idarəetmə */}
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {mode !== 'orbit' && (
            <button
              className="btn-ghost px-3 py-2 text-xs"
              onClick={resetView}
              title="Ümumi Görünüşə Qayıt"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ümumi Görünüş</span>
            </button>
          )}

          <button
            onClick={() => setCartOpen(!cartOpen)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              cartOpen
                ? 'border-white/25 bg-white/15 text-white'
                : 'border-white/10 bg-white/[0.04] text-zinc-100 hover:bg-white/[0.09]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Səbət</span>
            {cart.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-zinc-950">
                {cart.length}
                <span className="hidden font-semibold opacity-80 xl:inline">· {formatAZN(total)}</span>
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Mobil üçün idman növü seçici */}
      <div className="glass pointer-events-auto absolute left-2.5 right-2.5 top-[72px] rounded-2xl p-1.5 md:hidden">
        <SportSwitcher compact />
      </div>
    </>
  );
}
