import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Html, useCursor } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { SEAT_MAP } from '../../data/stadium';
import { SEAT_COLORS } from '../../config/colors';
import { useStadiumStore } from '../../store/useStadiumStore';
import { formatAZN } from '../../utils/format';
import type { Sector, VenueData } from '../../types';
import { SEAT_FRAME_GEOMETRY, SEAT_SHELL_GEOMETRY } from './geometries';

const COLORS = {
  available: new THREE.Color(SEAT_COLORS.available),
  availableVip: new THREE.Color(SEAT_COLORS.availableVip),
  sold: new THREE.Color(SEAT_COLORS.sold),
  hover: new THREE.Color(SEAT_COLORS.hover),
  selected: new THREE.Color(SEAT_COLORS.selected),
  inCart: new THREE.Color(SEAT_COLORS.inCart),
};

// Bütün sektorlar arasında paylaşılan tək material instansiyaları (GPU shader dəyişimi minimuma enir)
const seatShellMaterial = new THREE.MeshPhongMaterial({
  shininess: 36,
  specular: new THREE.Color('#475569'),
});
const seatFrameMaterial = new THREE.MeshPhongMaterial({
  color: '#171c26',
  shininess: 65,
  specular: new THREE.Color('#64748b'),
});

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();
const noRaycast = () => null;

function SectorSeats({ sector }: { sector: Sector }) {
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const seats = useMemo(() => sector.seatIds.map((id) => SEAT_MAP[id]), [sector]);
  const colorArray = useMemo(() => new Float32Array(seats.length * 3), [seats.length]);
  const [hovered, setHovered] = useState<number | null>(null);

  const mode = useStadiumStore((s) => s.mode);
  const activeSectorId = useStadiumStore((s) => s.activeSectorId);
  const selectedSeatId = useStadiumStore((s) => s.selectedSeatId);
  const soldSeatIds = useStadiumStore((s) => s.soldSeatIds);
  const cartKey = useStadiumStore((s) => s.cart.map((c) => c.seatId).join('|'));

  const interactive = mode === 'sector' && activeSectorId === sector.id;
  const dimmed = mode === 'sector' && activeSectorId !== null && activeSectorId !== sector.id;

  useCursor(interactive && hovered !== null && !soldSeatIds.has(seats[hovered]?.id), 'pointer', 'auto');

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    seats.forEach((seat, i) => {
      dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
      dummy.rotation.set(0, seat.rotationY, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
  }, [seats]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    const cartSet = new Set(cartKey ? cartKey.split('|') : []);
    const baseAvail = sector.category === 'vip' ? COLORS.availableVip : COLORS.available;

    seats.forEach((seat, i) => {
      let c = baseAvail;
      if (soldSeatIds.has(seat.id)) c = COLORS.sold;
      else if (seat.id === selectedSeatId) c = COLORS.selected;
      else if (cartSet.has(seat.id)) c = COLORS.inCart;
      else if (i === hovered && interactive) c = COLORS.hover;
      tmpColor.copy(c);
      if (dimmed) tmpColor.multiplyScalar(0.38);
      tmpColor.toArray(colorArray, i * 3);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seats, sector.category, colorArray, soldSeatIds, cartKey, selectedSeatId, hovered, interactive, dimmed]);

  useEffect(() => {
    if (!interactive) setHovered(null);
  }, [interactive]);

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId !== undefined && e.instanceId !== hovered) setHovered(e.instanceId);
  };
  const onOut = () => setHovered(null);
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6 || e.instanceId === undefined) return;
    const seat = seats[e.instanceId];
    if (soldSeatIds.has(seat.id)) {
      useStadiumStore.getState().pushToast('Bu oturacaq artıq satılıb.', 'error');
      return;
    }
    useStadiumStore.getState().selectSeat(seat.id);
  };

  const hoveredSeat = interactive && hovered !== null ? seats[hovered] : null;

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[SEAT_SHELL_GEOMETRY, seatShellMaterial, seats.length]}
        raycast={interactive ? THREE.InstancedMesh.prototype.raycast : noRaycast}
        onPointerMove={onMove}
        onPointerOut={onOut}
        onClick={onClick}
      >
        <instancedBufferAttribute attach="instanceColor" args={[colorArray, 3]} />
      </instancedMesh>

      {hoveredSeat && (
        <Html
          position={[hoveredSeat.position[0], hoveredSeat.position[1] + 1.35, hoveredSeat.position[2]]}
          center
          zIndexRange={[30, 10]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="glass whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-zinc-100">
            Sıra {hoveredSeat.row} · Yer {hoveredSeat.number}
            <span className="mx-1.5 text-zinc-500">|</span>
            {soldSeatIds.has(hoveredSeat.id) ? (
              <span className="text-zinc-400">Satılıb</span>
            ) : (
              <span className="text-amber-300">{formatAZN(hoveredSeat.price)}</span>
            )}
          </div>
        </Html>
      )}
    </>
  );
}

/**
 * Bütün arenanın oturacaqları:
 * - Tək 1 qlobal InstancedMesh: tünd anodlaşdırılmış metal qolaltılar/dayaqlar
 *   (Böyük futbol stadionunda uzaq Orbit baxışında gizlənir, yaxınlaşdıqda aktivləşir)
 * - Sektor başına 1 InstancedMesh: konturlu erqonomik oturacaq gövdələri
 */
export function Seats({ venue }: { venue: VenueData }) {
  const frameRef = useRef<THREE.InstancedMesh>(null!);
  const mode = useStadiumStore((s) => s.mode);
  const showFrames = venue.bowl.indoor || mode !== 'orbit';

  useLayoutEffect(() => {
    const mesh = frameRef.current;
    venue.seats.forEach((seat, i) => {
      dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
      dummy.rotation.set(0, seat.rotationY, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [venue.seats]);

  return (
    <group>
      <instancedMesh
        ref={frameRef}
        visible={showFrames}
        args={[SEAT_FRAME_GEOMETRY, seatFrameMaterial, venue.seats.length]}
        raycast={noRaycast}
      />

      {venue.sectors.map((s) => (
        <SectorSeats key={s.id} sector={s} />
      ))}
    </group>
  );
}
