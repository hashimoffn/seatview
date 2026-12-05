import { Stars } from '@react-three/drei';
import type { VenueData } from '../../types';

/**
 * Yüngül və kəskin stadion / arena işıqlandırması:
 * Ağır PMREM Environment əvəzinə balanslı 3-nöqtəli memari işıqlandırma
 * və 1024x1024 optimallaşdırılmış kölgə xəritəsi.
 */
export function Atmosphere({ venue }: { venue: VenueData }) {
  const { bowl } = venue;
  const scale = bowl.indoor ? 0.35 : 1;
  const shadowExtent = bowl.indoor ? 32 : 78;

  return (
    <>
      <color attach="background" args={[bowl.indoor ? '#05070e' : '#060914']} />
      <fog attach="fog" args={[bowl.indoor ? '#05070e' : '#060914', bowl.indoor ? 155 : 360, bowl.indoor ? 420 : 940]} />

      {!bowl.indoor && <Stars radius={360} depth={80} count={550} factor={4} saturation={0} fade speed={0} />}

      {/* Təbii göy-yer balanslı işıq */}
      <hemisphereLight args={['#a5c0f0', '#121826', bowl.indoor ? 0.85 : 0.78]} />

      {/* Əsas kölgə verən stadion işığı (yalnız oyun sahəsi detallarına kölgə) */}
      <directionalLight
        castShadow
        position={[48 * scale, 118 * scale, 38 * scale]}
        intensity={bowl.indoor ? 1.55 : 1.75}
        color="#fff6e8"
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={5}
        shadow-camera-far={bowl.indoor ? 140 : 280}
        shadow-bias={-0.0005}
      />

      {/* Əks tərəfdən soyuq kontur işığı (kreslo və metal səthlərə həcm verir) */}
      <directionalLight
        position={[-55 * scale, 72 * scale, -45 * scale]}
        intensity={0.75}
        color="#93b8f5"
      />

      {/* Meydança/kort üzərində fokuslanmış mərkəz işığı */}
      <pointLight
        position={[0, bowl.roofInnerY - 2, 0]}
        intensity={bowl.indoor ? 1.25 : 1.0}
        decay={0}
        distance={bowl.indoor ? 55 : 140}
        color="#fff9ee"
      />

      {/* Xarici stadion ərazisi */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.04, 0]}>
        <planeGeometry args={[1200, 1200]} />
        <meshLambertMaterial color="#090c14" />
      </mesh>
    </>
  );
}
