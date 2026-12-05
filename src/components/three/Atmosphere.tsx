import { Stars } from '@react-three/drei';
import type { VenueData } from '../../types';

/**
 * Sakit, balanslı gecə stadion işıqlandırması və duman:
 * - İşıq səviyyəsi göz yormayan, ciddi memari tonda tənzimlənib
 * - Duman arenadan kənardakı binaları yumşaldır, stadionu ön plana çıxarır
 */
export function Atmosphere({ venue }: { venue: VenueData }) {
  const { bowl } = venue;
  const scale = bowl.indoor ? 0.35 : 1;
  const shadowExtent = bowl.indoor ? 32 : 78;
  const fogNear = venue.sport === 'football' ? 235 : venue.sport === 'basketball' ? 78 : 70;
  const fogFar = venue.sport === 'football' ? 600 : venue.sport === 'basketball' ? 225 : 205;

  return (
    <>
      <color attach="background" args={[bowl.indoor ? '#060913' : '#070b16']} />
      <fog attach="fog" args={[bowl.indoor ? '#060913' : '#070b16', fogNear, fogFar]} />

      {!bowl.indoor && <Stars radius={380} depth={80} count={450} factor={3.5} saturation={0} fade speed={0} />}

      {/* Sakit mühit işığı */}
      <hemisphereLight args={['#8aa8db', '#0f1522', bowl.indoor ? 0.56 : 0.5]} />

      {/* Əsas kölgə verən stadion işığı */}
      <directionalLight
        castShadow
        position={[48 * scale, 118 * scale, 38 * scale]}
        intensity={bowl.indoor ? 1.08 : 1.2}
        color="#fff3e0"
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={5}
        shadow-camera-far={bowl.indoor ? 140 : 280}
        shadow-bias={-0.0006}
      />

      {/* Əks tərəfdən yumşaq soyuq kontur işığı */}
      <directionalLight
        position={[-55 * scale, 72 * scale, -45 * scale]}
        intensity={0.42}
        color="#8eb0e6"
      />

      {/* Meydança/kort üzərində yumşaq mərkəz vurğusu */}
      <pointLight
        position={[0, bowl.roofInnerY - 2, 0]}
        intensity={bowl.indoor ? 0.6 : 0.52}
        decay={0}
        distance={bowl.indoor ? 55 : 140}
        color="#fff5e4"
      />
    </>
  );
}
