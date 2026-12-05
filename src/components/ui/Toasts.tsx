import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useStadiumStore } from '../../store/useStadiumStore';
import type { ToastType } from '../../types';

const STYLES: Record<ToastType, { Icon: typeof Info; cls: string }> = {
  success: { Icon: CheckCircle2, cls: 'text-emerald-400' },
  error: { Icon: AlertCircle, cls: 'text-rose-400' },
  info: { Icon: Info, cls: 'text-zinc-300' },
};

/** Bildirişlər */
export function Toasts() {
  const toasts = useStadiumStore((s) => s.toasts);
  const dismiss = useStadiumStore((s) => s.dismissToast);

  return (
    <div className="pointer-events-none fixed left-1/2 top-[76px] z-[60] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 md:top-[84px]">
      {toasts.map((t) => {
        const { Icon, cls } = STYLES[t.type];
        return (
          <div
            key={t.id}
            className="glass pointer-events-auto flex animate-slide-up items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-sm"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cls}`} />
            <span className="flex-1 text-zinc-100">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="text-zinc-500 hover:text-white" aria-label="Bağla">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
