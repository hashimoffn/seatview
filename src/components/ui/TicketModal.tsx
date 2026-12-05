import { CheckCircle2, Printer, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { APP_NAME } from '../../data/match';
import { useStadiumStore } from '../../store/useStadiumStore';
import { formatAZN } from '../../utils/format';

/** Ödənişdən sonra SeatView QR kodlu elektron bilet modalı */
export function TicketModal() {
  const order = useStadiumStore((s) => s.order);
  const closeOrder = useStadiumStore((s) => s.closeOrder);
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={closeOrder}
    >
      <div
        id="ticket-print"
        className="glass scroll-thin flex max-h-[92vh] w-full max-w-2xl animate-scale-in flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-500/15">
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Ödəniş uğurla tamamlandı</h2>
              <p className="text-xs text-zinc-400">
                {APP_NAME} · Sifariş № <span className="font-mono text-zinc-200">{order.id}</span> · {order.createdAt}
              </p>
            </div>
          </div>
          <button
            onClick={closeOrder}
            className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="Bağla"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="scroll-thin grid gap-3 overflow-y-auto p-4 sm:p-5">
          {order.tickets.map((t) => (
            <div
              key={t.ticketId}
              className="flex overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 ring-1 ring-white/10"
            >
              <div className="min-w-0 flex-1 p-4">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                  <span>{APP_NAME} E-Bilet</span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-zinc-400">{t.sportLabel}</span>
                </div>
                <div className="mt-1 truncate text-base font-bold text-white">{t.matchTitle}</div>
                <div className="text-[11px] text-zinc-400">
                  {t.matchDate} · {t.venue}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                  {[
                    ['Sektor', t.sectorCode],
                    ['Sıra', t.row],
                    ['Yer', t.number],
                    ['Qiymət', formatAZN(t.price)],
                  ].map(([k, v]) => (
                    <div key={k as string}>
                      <div className="text-[10px] text-zinc-500">{k}</div>
                      <div className="font-bold text-zinc-100">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 truncate text-[10px] text-zinc-500">
                  {t.tierLabel} · <span className="font-mono">{t.ticketId}</span>
                </div>
              </div>
              <div className="relative w-0 border-l-2 border-dashed border-white/15">
                <span className="absolute -left-[9px] -top-2 h-4 w-4 rounded-full bg-zinc-950" />
                <span className="absolute -bottom-2 -left-[9px] h-4 w-4 rounded-full bg-zinc-950" />
              </div>
              <div className="grid place-items-center p-3 sm:p-4">
                <div className="rounded-xl bg-white p-2">
                  <QRCodeSVG value={t.qrPayload} size={92} level="M" fgColor="#09090b" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/[0.08] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[11px] text-zinc-400">Ödənilən məbləğ</div>
            <div className="text-xl font-bold text-white">{formatAZN(order.total)}</div>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1 sm:flex-none" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Çap Et
            </button>
            <button className="btn-primary flex-1 sm:flex-none" onClick={closeOrder}>
              Bağla
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
