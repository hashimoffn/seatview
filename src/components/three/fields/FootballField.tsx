import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { VenueData } from '../../../types';
import { createRibbonTexture, getFootballTurfTextures, getNetAlphaTexture } from '../textures';

const PITCH_L = 105;
const PITCH_W = 68;
const HALF_L = PITCH_L / 2;
const HALF_W = PITCH_W / 2;
const LINE_W = 0.14;
const LINE_Y = 0.17;
const ARC_HALF = Math.acos(5.5 / 9.15);

const GOAL_W = 7.32;
const GOAL_H = 2.44;
const GOAL_D = 2.35;
const POST_R = 0.065;

const lineMat = new THREE.MeshStandardMaterial({
  color: '#e8edf5',
  roughness: 0.72,
  polygonOffset: true,
  polygonOffsetFactor: -3,
  polygonOffsetUnits: -3,
});
const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28, metalness: 0.25 });
const frameMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, metalness: 0.6 });
const dugoutGlassMat = new THREE.MeshStandardMaterial({
  color: '#94a3b8',
  transparent: true,
  opacity: 0.32,
  roughness: 0.15,
  metalness: 0.7,
});
const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#181e29', roughness: 0.4, metalness: 0.7 });

function Strip({ x, z, sx, sz }: { x: number; z: number; sx: number; sz: number }) {
  return (
    <mesh position={[x, LINE_Y, z]} rotation-x={-Math.PI / 2} material={lineMat} receiveShadow>
      <planeGeometry args={[sx, sz]} />
    </mesh>
  );
}

function Arc({
  x,
  z,
  r,
  start = 0,
  length = Math.PI * 2,
  filled = false,
}: {
  x: number;
  z: number;
  r: number;
  start?: number;
  length?: number;
  filled?: boolean;
}) {
  return (
    <mesh position={[x, LINE_Y, z]} rotation-x={-Math.PI / 2} material={lineMat} receiveShadow>
      {filled ? (
        <circleGeometry args={[r, 24]} />
      ) : (
        <ringGeometry args={[r - LINE_W / 2, r + LINE_W / 2, 72, 1, start, length]} />
      )}
    </mesh>
  );
}

function HalfMarkings({ side }: { side: 1 | -1 }) {
  const goalLineX = side * HALF_L;
  const penaltySpotX = side * (HALF_L - 11);
  const arcStart = side === -1 ? -ARC_HALF : Math.PI - ARC_HALF;

  return (
    <group>
      <Strip x={side * (HALF_L - 16.5)} z={0} sx={LINE_W} sz={40.32} />
      <Strip x={side * (HALF_L - 8.25)} z={20.16} sx={16.5} sz={LINE_W} />
      <Strip x={side * (HALF_L - 8.25)} z={-20.16} sx={16.5} sz={LINE_W} />

      <Strip x={side * (HALF_L - 5.5)} z={0} sx={LINE_W} sz={18.32} />
      <Strip x={side * (HALF_L - 2.75)} z={9.16} sx={5.5} sz={LINE_W} />
      <Strip x={side * (HALF_L - 2.75)} z={-9.16} sx={5.5} sz={LINE_W} />

      <Arc x={penaltySpotX} z={0} r={0.2} filled />
      <Arc x={penaltySpotX} z={0} r={9.15} start={arcStart} length={ARC_HALF * 2} />

      {[1, -1].map((zs) => {
        const qx = -side;
        const qy = zs;
        const start = qx > 0 ? (qy > 0 ? 0 : Math.PI * 1.5) : qy > 0 ? Math.PI / 2 : Math.PI;
        return <Arc key={zs} x={goalLineX} z={zs * HALF_W} r={1} start={start} length={Math.PI / 2} />;
      })}
    </group>
  );
}

function Goal({ side, netBackMat, netSideMat }: { side: 1 | -1; netBackMat: THREE.Material; netSideMat: THREE.Material }) {
  const x = side * HALF_L;
  const back = side * GOAL_D;

  return (
    <group position={[x, 0.02, 0]}>
      {/* Dirəklər */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, GOAL_H / 2, (s * GOAL_W) / 2]} material={postMat} castShadow>
          <cylinderGeometry args={[POST_R, POST_R, GOAL_H, 16]} />
        </mesh>
      ))}
      {/* Üfüqi tir */}
      <mesh position={[0, GOAL_H, 0]} rotation-x={Math.PI / 2} material={postMat} castShadow>
        <cylinderGeometry args={[POST_R, POST_R, GOAL_W + POST_R * 2, 16]} />
      </mesh>
      {/* Arxa dayaqlar və gərgi çərçivəsi */}
      {[-1, 1].map((s) => (
        <group key={`s${s}`}>
          <mesh position={[back, GOAL_H * 0.48, (s * GOAL_W) / 2]} material={frameMat}>
            <cylinderGeometry args={[0.032, 0.032, GOAL_H * 0.96, 10]} />
          </mesh>
          <mesh position={[back * 0.5, 0.03, (s * GOAL_W) / 2]} rotation-z={Math.PI / 2} material={frameMat}>
            <cylinderGeometry args={[0.03, 0.03, GOAL_D, 8]} />
          </mesh>
          <mesh position={[back * 0.5, GOAL_H * 0.96, (s * GOAL_W) / 2]} rotation-z={Math.PI / 2} material={frameMat}>
            <cylinderGeometry args={[0.028, 0.028, GOAL_D, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[back, 0.03, 0]} rotation-x={Math.PI / 2} material={frameMat}>
        <cylinderGeometry args={[0.03, 0.03, GOAL_W, 8]} />
      </mesh>
      <mesh position={[back, GOAL_H * 0.96, 0]} rotation-x={Math.PI / 2} material={frameMat}>
        <cylinderGeometry args={[0.028, 0.028, GOAL_W, 8]} />
      </mesh>

      {/* İncə kvadrat tor (teksturlu) */}
      <mesh position={[back, GOAL_H * 0.48, 0]} rotation-y={Math.PI / 2} material={netBackMat}>
        <planeGeometry args={[GOAL_W, GOAL_H * 0.96]} />
      </mesh>
      <mesh position={[back * 0.5, GOAL_H * 0.96, 0]} rotation-x={-Math.PI / 2} material={netSideMat}>
        <planeGeometry args={[GOAL_D, GOAL_W]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`n${s}`} position={[back * 0.5, GOAL_H * 0.48, (s * GOAL_W) / 2]} material={netSideMat}>
          <planeGeometry args={[GOAL_D, GOAL_H * 0.96]} />
        </mesh>
      ))}
    </group>
  );
}

/** Ehtiyat skamyalar (şüşə örtüklü texniki zona) */
function TeamDugouts() {
  return (
    <group position={[0, 0, -(HALF_W + 4.4)]}>
      {[-12, 12].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.1, 0]} material={darkMetalMat} receiveShadow>
            <boxGeometry args={[9.5, 0.2, 2.2]} />
          </mesh>
          <mesh position={[0, 1.15, -0.95]} material={dugoutGlassMat}>
            <boxGeometry args={[9.4, 2.1, 0.08]} />
          </mesh>
          <mesh position={[0, 2.18, -0.25]} rotation-x={0.18} material={dugoutGlassMat}>
            <boxGeometry args={[9.4, 0.08, 1.65]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Realist futbol meydançası + qapılar + künc bayraqları + LED reklam lövhələri */
export function FootballField({ venue }: { venue: VenueData }) {
  const { map: turfMap, roughnessMap: turfRough } = useMemo(() => getFootballTurfTextures(), []);

  const { netBackMat, netSideMat } = useMemo(() => {
    const baseNet = getNetAlphaTexture();
    const tBack = baseNet.clone();
    tBack.needsUpdate = true;
    tBack.repeat.set(36, 12);
    const tSide = baseNet.clone();
    tSide.needsUpdate = true;
    tSide.repeat.set(12, 12);
    const mk = (t: THREE.Texture) =>
      new THREE.MeshBasicMaterial({
        map: t,
        color: '#e2e8f0',
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
    return { netBackMat: mk(tBack), netSideMat: mk(tSide) };
  }, []);

  const adMat = useMemo(() => {
    const tex = createRibbonTexture(venue.match.ribbonText, '#38bdf8').clone();
    tex.needsUpdate = true;
    tex.repeat.set(3, 1);
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: '#b8c2d0',
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }, [venue.match.ribbonText]);

  useEffect(() => {
    return () => {
      netBackMat.map?.dispose();
      netBackMat.dispose();
      netSideMat.map?.dispose();
      netSideMat.dispose();
      adMat.map?.dispose();
      adMat.dispose();
    };
  }, [netBackMat, netSideMat, adMat]);

  return (
    <group>
      {/* Meydança ətrafı atletika/tartan örtüyü */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, 0]} receiveShadow>
        <circleGeometry args={[venue.bowl.innerA + 4, 84]} />
        <meshStandardMaterial color="#182026" roughness={0.94} metalness={0.05} />
      </mesh>

      {/* Ot kənar zolağı */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 0]} receiveShadow>
        <planeGeometry args={[PITCH_L + 11, PITCH_W + 9]} />
        <meshStandardMaterial
          color="#1a4320"
          roughness={0.96}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Realist zolaqlı çəmən örtüyü */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.12, 0]} receiveShadow>
        <planeGeometry args={[PITCH_L, PITCH_W]} />
        <meshStandardMaterial
          map={turfMap}
          roughnessMap={turfRough}
          roughness={0.92}
          metalness={0.02}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      {/* Ağ FIFA xətləri */}
      <Strip x={0} z={HALF_W} sx={PITCH_L + LINE_W} sz={LINE_W} />
      <Strip x={0} z={-HALF_W} sx={PITCH_L + LINE_W} sz={LINE_W} />
      <Strip x={HALF_L} z={0} sx={LINE_W} sz={PITCH_W} />
      <Strip x={-HALF_L} z={0} sx={LINE_W} sz={PITCH_W} />
      <Strip x={0} z={0} sx={LINE_W} sz={PITCH_W} />
      <Arc x={0} z={0} r={9.15} />
      <Arc x={0} z={0} r={0.24} filled />
      <HalfMarkings side={-1} />
      <HalfMarkings side={1} />

      {/* Künc bayraqları */}
      {[
        [-HALF_L, -HALF_W],
        [HALF_L, -HALF_W],
        [-HALF_L, HALF_W],
        [HALF_L, HALF_W],
      ].map(([cx, cz], i) => (
        <group key={i} position={[cx, 0.12, cz]}>
          <mesh position={[0, 0.75, 0]} material={postMat}>
            <cylinderGeometry args={[0.022, 0.022, 1.5, 8]} />
          </mesh>
          <mesh position={[0.18, 1.38, 0]}>
            <planeGeometry args={[0.36, 0.24]} />
            <meshStandardMaterial color="#eab308" side={THREE.DoubleSide} roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* 3D Qapılar */}
      <group position={[0, 0.1, 0]}>
        <Goal side={-1} netBackMat={netBackMat} netSideMat={netSideMat} />
        <Goal side={1} netBackMat={netBackMat} netSideMat={netSideMat} />
      </group>

      {/* Ehtiyat skamyalar */}
      <TeamDugouts />

      {/* Rəqəmsal LED perimetr lövhələri */}
      {[
        { pos: [0, 0.52, -(HALF_W + 6.8)] as [number, number, number], rot: 0, len: PITCH_L - 4 },
        { pos: [0, 0.52, HALF_W + 6.8] as [number, number, number], rot: Math.PI, len: PITCH_L - 4 },
        { pos: [HALF_L + 7.5, 0.52, 0] as [number, number, number], rot: -Math.PI / 2, len: PITCH_W - 6 },
        { pos: [-(HALF_L + 7.5), 0.52, 0] as [number, number, number], rot: Math.PI / 2, len: PITCH_W - 6 },
      ].map((b, i) => (
        <group key={i} position={b.pos} rotation-y={b.rot}>
          <mesh material={darkMetalMat} castShadow>
            <boxGeometry args={[b.len, 0.96, 0.18]} />
          </mesh>
          <mesh position={[0, 0, 0.16]} material={adMat}>
            <planeGeometry args={[b.len, 0.86]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
