import { useEffect } from 'react';
import { StadiumScene } from './components/three/StadiumScene';
import { TopBar } from './components/ui/TopBar';
import { ModeHint } from './components/ui/ModeHint';
import { SectorInfoPanel } from './components/ui/SectorInfoPanel';
import { SeatInfoCard } from './components/ui/SeatInfoCard';
import { CartPanel } from './components/ui/CartPanel';
import { TicketModal } from './components/ui/TicketModal';
import { Toasts } from './components/ui/Toasts';
import { useStadiumStore } from './store/useStadiumStore';

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const s = useStadiumStore.getState();
      if (s.order) s.closeOrder();
      else if (s.cartOpen) s.setCartOpen(false);
      else s.goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  useKeyboardShortcuts();

  return (
    <div className="relative h-full w-full overflow-hidden">
      <StadiumScene />

      {/* HUD qatı: yalnız interaktiv panellər kliklənir */}
      <div className="pointer-events-none absolute inset-0 z-10">
        <TopBar />
        <ModeHint />
        <SectorInfoPanel />
        <SeatInfoCard />
        <CartPanel />
      </div>

      <Toasts />
      <TicketModal />
    </div>
  );
}
