import { Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { VENUES } from '../../data/stadium';
import { useStadiumStore } from '../../store/useStadiumStore';
import { Atmosphere } from './Atmosphere';
import { CircularBowl } from './CircularBowl';
import { CitySkyline } from './CitySkyline';
import { Seats } from './Seats';
import { SectorZones } from './SectorZones';
import { SelectedSeatMarker } from './SelectedSeatMarker';
import { CameraRig } from './CameraRig';
import { FootballField } from './fields/FootballField';
import { BasketballCourt } from './fields/BasketballCourt';
import { VolleyballCourt } from './fields/VolleyballCourt';

function ActiveVenue() {
  const sport = useStadiumStore((s) => s.sport);
  const venue = VENUES[sport];

  return (
    <group key={sport}>
      <Atmosphere venue={venue} />
      {sport === 'football' && <FootballField venue={venue} />}
      {sport === 'basketball' && <BasketballCourt venue={venue} />}
      {sport === 'volleyball' && <VolleyballCourt venue={venue} />}
      <CircularBowl venue={venue} />
      <CitySkyline venue={venue} />
      <Seats venue={venue} />
      <SectorZones venue={venue} />
      <SelectedSeatMarker />
    </group>
  );
}

/** Bütün 3D səhnənin kompozisiyası — 60 FPS üçün optimallaşdırılmış WebGL tənzimləmələri */
export function StadiumScene() {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.25]}
      camera={{ position: [175, 138, 225], fov: 46, near: 0.15, far: 1400 }}
      gl={{
        antialias: true,
        stencil: false,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      className="!absolute inset-0"
    >
      <Suspense fallback={null}>
        <ActiveVenue />
      </Suspense>
      <CameraRig />
    </Canvas>
  );
}
