import { CreditCard, Loader2, ShoppingBag, Ticket, Trash2, X } from 'lucide-react';
import { MAX_CART_ITEMS } from '../../data/match';
import { useStadiumStore } from '../../store/useStadiumStore';
import { formatAZN } from '../../utils/format';

/** Sağ səbət paneli (TopBar-dakı Səbət düyməsi ilə açılıb-bağlanır) */
export function CartPanel() {
  const cart = useStadiumStore((s) => s.cart);
  const cartOpen = useStadiumStore((s) => s.cartOpen);
  const isProcessing = useStadiumStore((s) => s.isProcessing);
  const { setCartOpen, removeFromCart, clearCart, checkout, selectSeat } = useStadiumStore.getState();

  if (!cartOpen) return null;

  const total = cart.reduce((sum, c) => sum + c.price, 0);

  return (
    <aside className="glass pointer-events-auto absolute left-2.5 right-2.5 top-[130px] flex max-h-[calc(100%-150px)] animate-scale-in flex-col rounded-2xl sm:left-auto sm:right-4 sm:w-[21.5rem] md:top-[84px] md:max-h-[calc(100%-104px)]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-zinc-300" />
          <h3 className="text-sm font-semibold text-white">Bilet Səbəti</h3>
          <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
            {cart.length}/{MAX_CART_ITEMS}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="rounded-lg px-2 py-1 text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              Təmizlə
            </button>
          )}
          <button
            onClick={() => setCartOpen(false)}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Bağla"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="scroll-thin flex-1 space-y-2 overflow-y-auto p-3">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/[0.06] bg-white/[0.03]">
              <Ticket className="h-5 w-5 text-zinc-500" />
            </div>
            <p className="text-sm font-medium text-zinc-300">Səbətiniz boşdur</p>
            <p className="text-xs text-zinc-500">Sektor və oturacaq seçərək bilet əlavə edin.</p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.seatId}
              className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 transition hover:border-white/15"
            >
              <button
                onClick={() => {
                  selectSeat(item.seatId);
                  setCartOpen(false);
                }}
                className="min-w-0 flex-1 text-left"
                title="Oturacaqdan bax"
              >
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-300">
                    {item.sportLabel}
                  </span>
                  <span className="truncate text-xs font-semibold text-zinc-100">{item.matchTitle}</span>
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  Sektor {item.sectorCode} · Sıra {item.row} · Yer {item.number}
                </div>
              </button>
              <div className="text-sm font-bold text-amber-300">{formatAZN(item.price)}</div>
              <button
                onClick={() => removeFromCart(item.seatId)}
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                aria-label="Sil"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="space-y-3 border-t border-white/[0.08] p-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[11px] text-zinc-400">Ümumi məbləğ</div>
            <div className="text-[11px] text-zinc-500">{cart.length} bilet</div>
          </div>
          <div className="text-2xl font-bold tracking-tight text-white">{formatAZN(total)}</div>
        </div>
        <button className="btn-primary w-full py-3" disabled={!cart.length || isProcessing} onClick={checkout}>
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Ödəniş emal olunur...
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" /> Bileti Rəsmiləşdir (Ödəniş)
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
