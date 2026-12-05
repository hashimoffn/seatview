import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useStadiumStore } from '../../store/useStadiumStore';
import type { BowlSpec, Sector, VenueData } from '../../types';
import { buildSectorWedgeGeometry } from './geometries';

const noRaycast = () => null;

/**
 * Orbit rejimində dairəvi sektor seçimi.
 * Üzərinə gəldikdə panel açılmır — yalnız zərif 3D işıqlanma və kontur görünür.
 * Sektorun bütün məlumatları kliklə seçildikdə sol paneldə göstərilir.
 */
function SectorZone({ bowl, sector, interactive }: { bowl: BowlSpec; sector: Sector; interactive: boolean }) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null!);
  const lineMatRef = useRef<THREE.LineBasicMaterial>(null!);
  const hovered = useStadiumStore((s) => s.hoveredSectorId === sector.id);

  useCursor(interactive && hovered, 'pointer', 'auto');

  const { surface, outline } = useMemo(() => buildSectorWedgeGeometry(bowl, sector, 10), [bowl, sector]);
  const lineObj = useMemo(() => {
    const mat = new THREE.LineBasicMaterial({
      color: sector.accent,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    lineMatRef.current = mat;
    return new THREE.Line(outline, mat);
  }, [outline, sector.accent]);

  useEffect(() => {
    return () => {
      surface.dispose();
      outline.dispose();
      lineMatRef.current?.dispose();
    };
  }, [surface, outline]);

  useFrame((_, dt) => {
    const targetFill = interactive && hovered ? 0.22 : 0;
    const targetLine = interactive && hovered ? 0.9 : 0;
    const mat = matRef.current;
    const lMat = lineMatRef.current;
    if (Math.abs(mat.opacity - targetFill) > 0.002) {
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetFill, 14, dt);
    } else if (mat.opacity !== targetFill) {
      mat.opacity = targetFill;
    }
    if (lMat && Math.abs(lMat.opacity - targetLine) > 0.002) {
      lMat.opacity = THREE.MathUtils.damp(lMat.opacity, targetLine, 14, dt);
    } else if (lMat && lMat.opacity !== targetLine) {
      lMat.opacity = targetLine;
    }
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    useStadiumStore.getState().hoverSector(sector.id);
  };
  const onOut = () => {
    if (useStadiumStore.getState().hoveredSectorId === sector.id) {
      useStadiumStore.getState().hoverSector(null);
    }
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    useStadiumStore.getState().enterSector(sector.id);
  };

  return (
    <>
      <mesh
        geometry={surface}
        raycast={interactive ? THREE.Mesh.prototype.raycast : noRaycast}
        onPointerMove={onMove}
        onPointerOut={onOut}
        onClick={onClick}
        renderOrder={2}
      >
        <meshBasicMaterial
          ref={matRef}
          color={sector.accent}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <primitive object={lineObj} visible={interactive && hovered} renderOrder={3} />
    </>
  );
}

export function SectorZones({ venue }: { venue: VenueData }) {
  const mode = useStadiumStore((s) => s.mode);
  const interactive = mode === 'orbit';

  return (
    <group visible={interactive}>
      {venue.sectors.map((s) => (
        <SectorZone key={s.id} bowl={venue.bowl} sector={s} interactive={interactive} />
      ))}
    </group>
  );
}
