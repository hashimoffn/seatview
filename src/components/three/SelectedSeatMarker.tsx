import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SEAT_MAP } from '../../data/stadium';
import { SEAT_COLORS } from '../../config/colors';
import { useStadiumStore } from '../../store/useStadiumStore';

/**
 * Seçilmiş oturacağın minimal memari göstəricisi (POV rejimində gizlənir).
 */
export function SelectedSeatMarker() {
  const selectedSeatId = useStadiumStore((s) => s.selectedSeatId);
  const mode = useStadiumStore((s) => s.mode);
  const ringRef = useRef<THREE.Mesh>(null!);
  const dotRef = useRef<THREE.Mesh>(null!);

  useFrame(({ clock }) => {
    if (!ringRef.current || !dotRef.current) return;
    const t = clock.getElapsedTime();
    const s = 1 + (Math.sin(t * 3.2) * 0.5 + 0.5) * 0.4;
    ringRef.current.scale.set(s, s, s);
    (ringRef.current.material as THREE.MeshBasicMaterial).opacity = 0.85 - (s - 1) * 1.4;
    dotRef.current.position.y = 1.45 + Math.sin(t * 2.5) * 0.08;
  });

  if (!selectedSeatId || mode === 'pov') return null;
  const seat = SEAT_MAP[selectedSeatId];
  if (!seat) return null;

  return (
    <group position={seat.position}>
      {/* Zərif işıq xətti */}
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.95, 8]} />
        <meshBasicMaterial color={SEAT_COLORS.selected} transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <mesh ref={dotRef} position={[0, 1.45, 0]}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshBasicMaterial color={SEAT_COLORS.selected} toneMapped={false} />
      </mesh>
      <mesh ref={ringRef} rotation-x={-Math.PI / 2} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.38, 0.48, 32]} />
        <meshBasicMaterial color={SEAT_COLORS.selected} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
