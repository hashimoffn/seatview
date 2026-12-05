import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { SEAT_MAP, SECTOR_MAP, VENUES } from '../../data/stadium';
import { useStadiumStore } from '../../store/useStadiumStore';
import type { CameraMode, SportId } from '../../types';
import { PovLook } from './PovLook';

interface View {
  kind: CameraMode;
  sport: SportId;
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  seatId?: string;
}

function resolveView(sport: SportId, mode: CameraMode, activeSectorId: string | null, selectedSeatId: string | null, portrait: boolean): View {
  const { bowl } = VENUES[sport];

  if (mode === 'pov' && selectedSeatId && SEAT_MAP[selectedSeatId]) {
    const seat = SEAT_MAP[selectedSeatId];
    return {
      kind: 'pov',
      sport,
      position: new THREE.Vector3(...seat.eye),
      target: new THREE.Vector3(...bowl.focusPoint),
      fov: 60,
      seatId: seat.id,
    };
  }

  if (mode === 'sector' && activeSectorId && SECTOR_MAP[activeSectorId]) {
    const sector = SECTOR_MAP[activeSectorId];
    const target = new THREE.Vector3(...sector.cameraTarget);
    const position = new THREE.Vector3(...sector.cameraPosition);
    if (portrait) position.sub(target).multiplyScalar(1.42).add(target);
    return { kind: 'sector', sport, position, target, fov: 46 };
  }

  const target = new THREE.Vector3(...bowl.orbitTarget);
  const position = new THREE.Vector3(...bowl.orbitPosition);
  if (portrait) position.sub(target).multiplyScalar(1.55).add(target);
  return { kind: 'orbit', sport, position, target, fov: 46 };
}

/**
 * Kamera idarəçisi:
 * - İdman növü dəyişəndə yeni arenanın miqyasına uyğun hamar giriş animasiyası
 * - Orbit / Sektor / POV rejimləri arası hamar GSAP keçidləri
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const get = useThree((s) => s.get);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const prevSportRef = useRef<SportId | null>(null);
  const [povSeatId, setPovSeatId] = useState<string | null>(null);

  const sport = useStadiumStore((s) => s.sport);
  const mode = useStadiumStore((s) => s.mode);
  const activeSectorId = useStadiumStore((s) => s.activeSectorId);
  const selectedSeatId = useStadiumStore((s) => s.selectedSeatId);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const { size } = get();
    const portrait = size.width < size.height * 0.9;
    const view = resolveView(sport, mode, activeSectorId, selectedSeatId, portrait);
    const { bowl } = VENUES[sport];
    const sportChanged = prevSportRef.current !== sport;
    const isInitial = prevSportRef.current === null;
    prevSportRef.current = sport;

    setPovSeatId(null);
    controls.enabled = false;
    controls.minDistance = 0;
    controls.maxDistance = Infinity;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;

    // Arena dəyişəndə (və ya ilk açılışda) yeni arenanın giriş nöqtəsindən başla
    let look: THREE.Vector3;
    if (sportChanged && view.kind === 'orbit') {
      const intro = new THREE.Vector3(...bowl.introPosition);
      if (portrait) intro.multiplyScalar(1.45);
      camera.position.copy(intro);
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
      look = new THREE.Vector3(...bowl.orbitTarget);
      controls.target.copy(look);
      camera.lookAt(look);
    } else if (sportChanged) {
      // Başqa arenadakı səbət biletinə birbaşa keçid
      camera.position.copy(new THREE.Vector3(...bowl.orbitPosition));
      look = new THREE.Vector3(...bowl.orbitTarget);
      controls.target.copy(look);
      camera.lookAt(look);
    } else {
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      look = camera.position
        .clone()
        .addScaledVector(forward, Math.max(camera.position.distanceTo(controls.target), 8));
    }

    const duration = isInitial ? 2.2 : sportChanged ? 1.45 : view.kind === 'pov' ? 1.7 : 1.35;

    const tl = gsap.timeline({
      defaults: { duration, ease: sportChanged ? 'power3.out' : 'power3.inOut' },
      onUpdate: () => {
        controls.target.copy(look);
        camera.lookAt(look);
        camera.updateProjectionMatrix();
      },
      onComplete: () => {
        controls.target.copy(view.target);
        camera.lookAt(view.target);
        if (view.kind === 'pov') {
          setPovSeatId(view.seatId ?? null);
        } else {
          const lim = view.kind === 'orbit' ? bowl.orbitLimits : bowl.sectorLimits;
          controls.minDistance = lim.min;
          controls.maxDistance = lim.max;
          controls.minPolarAngle = 0.12;
          controls.maxPolarAngle = view.kind === 'orbit' ? Math.PI / 2.22 : Math.PI / 2.04;
          controls.enabled = true;
          controls.update();
        }
      },
    });

    tl.to(camera.position, { x: view.position.x, y: view.position.y, z: view.position.z }, 0)
      .to(look, { x: view.target.x, y: view.target.y, z: view.target.z }, 0)
      .to(camera, { fov: view.fov }, 0);

    return () => {
      tl.kill();
    };
  }, [sport, mode, activeSectorId, selectedSeatId, camera, get]);

  const povEye = useMemo(
    () => (povSeatId && SEAT_MAP[povSeatId] ? new THREE.Vector3(...SEAT_MAP[povSeatId].eye) : null),
    [povSeatId],
  );
  const povFocus = useMemo(
    () => new THREE.Vector3(...VENUES[sport].bowl.focusPoint),
    [sport],
  );

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.075}
        enablePan={false}
        rotateSpeed={0.55}
        zoomSpeed={0.85}
      />
      {povEye && <PovLook key={povSeatId} eye={povEye} target={povFocus} />}
    </>
  );
}
