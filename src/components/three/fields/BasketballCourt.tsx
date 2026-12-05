import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { VenueData } from '../../../types';
import {
  createJumbotronTexture,
  createRibbonTexture,
  getBasketballCourtTextures,
  getNetAlphaTexture,
} from '../textures';

const padMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72, metalness: 0.15 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.75 });
const rimMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.32, metalness: 0.6 });
const glassMat = new THREE.MeshStandardMaterial({
  color: '#e2e8f0',
  transparent: true,
  opacity: 0.28,
  roughness: 0.08,
  metalness: 0.25,
  side: THREE.DoubleSide,
});
const whiteLineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
const clockMat = new THREE.MeshBasicMaterial({ color: '#ef4444', toneMapped: false });

/** FIBA / NBA üslublu 3D basketbol səbəti (hidravlik dayaq + şüşə lövhə + halqa + tor + 24s tablo) */
function BasketballHoop({ side, netMat }: { side: 1 | -1; netMat: THREE.Material }) {
  // Mərkəzdən səbət x = side * 12.425m (FIBA: kənardan 1.575m içəridə)
  const rimX = side * 12.425;
  const boardX = side * 12.8;
  const baseX = side * 15.2;
  const dir = -side; // meydança mərkəzinə doğru

  return (
    <group>
      {/* Yumşaq örtüklü ağır hidravlik baza */}
      <mesh position={[baseX, 0.75, 0]} material={padMat} castShadow receiveShadow>
        <boxGeometry args={[2.1, 1.5, 1.35]} />
      </mesh>
      {/* Maili əsas qol */}
      <mesh
        position={[side * 14.3, 2.25, 0]}
        rotation-z={side * 0.42}
        material={padMat}
        castShadow
      >
        <boxGeometry args={[0.36, 2.6, 0.38]} />
      </mesh>
      {/* Üst horizontal konsol qolu */}
      <mesh position={[side * 13.5, 3.32, 0]} material={steelMat} castShadow>
        <boxGeometry args={[1.45, 0.22, 0.26]} />
      </mesh>

      {/* Şüşə lövhə (1.8m x 1.05m) */}
      <group position={[boardX, 3.42, 0]}>
        <mesh material={glassMat}>
          <boxGeometry args={[0.04, 1.05, 1.8]} />
        </mesh>
        {/* Ağ xarici çərçivə */}
        <mesh position={[dir * 0.025, 0.505, 0]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 0.04, 1.8]} />
        </mesh>
        <mesh position={[dir * 0.025, -0.505, 0]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 0.04, 1.8]} />
        </mesh>
        <mesh position={[dir * 0.025, 0, 0.88]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 1.05, 0.04]} />
        </mesh>
        <mesh position={[dir * 0.025, 0, -0.88]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 1.05, 0.04]} />
        </mesh>
        {/* Daxili atış kvadratı */}
        <mesh position={[dir * 0.026, -0.02, 0]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 0.03, 0.59]} />
        </mesh>
        <mesh position={[dir * 0.026, -0.42, 0]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 0.03, 0.59]} />
        </mesh>
        <mesh position={[dir * 0.026, -0.22, 0.28]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 0.43, 0.03]} />
        </mesh>
        <mesh position={[dir * 0.026, -0.22, -0.28]} material={whiteLineMat}>
          <boxGeometry args={[0.01, 0.43, 0.03]} />
        </mesh>
        {/* 24 saniyəlik tablo */}
        <mesh position={[0, 0.78, 0]} material={padMat}>
          <boxGeometry args={[0.3, 0.42, 0.56]} />
        </mesh>
        <mesh position={[dir * 0.16, 0.78, 0]} material={clockMat}>
          <boxGeometry args={[0.01, 0.24, 0.36]} />
        </mesh>
      </group>

      {/* Halqa (3.05m hündürlükdə) və tor */}
      <mesh position={[rimX, 3.05, 0]} rotation-x={Math.PI / 2} material={rimMat} castShadow>
        <torusGeometry args={[0.23, 0.018, 12, 24]} />
      </mesh>
      <mesh position={[rimX, 2.83, 0]} material={netMat}>
        <cylinderGeometry args={[0.22, 0.13, 0.42, 16, 1, true]} />
      </mesh>
    </group>
  );
}

/** Mərkəzdən asılı 4-tərəfli Arena Jumbotron (HD Kub Tablo) */
function CenterJumbotron({ venue }: { venue: VenueData }) {
  const screenTex = useMemo(() => createJumbotronTexture(venue.match), [venue.match]);
  const tickerTex = useMemo(() => createRibbonTexture(venue.match.ribbonText, '#d4a13e'), [venue.match.ribbonText]);

  const y = 13.4;
  const screenW = 5.4;
  const screenH = 2.9;
  const half = screenW / 2 + 0.14;

  return (
    <group position={[0, y, 0]}>
      {/* Asma polad kanatlar (tavana doğru) */}
      {[
        [-2.2, -2.2],
        [2.2, -2.2],
        [-2.2, 2.2],
        [2.2, 2.2],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 4.2, cz]} material={steelMat}>
          <cylinderGeometry args={[0.04, 0.04, 8.2, 8]} />
        </mesh>
      ))}

      {/* Əsas tünd polad korpus */}
      <mesh material={steelMat}>
        <boxGeometry args={[screenW, screenH + 0.5, screenW]} />
      </mesh>

      {/* 4 tərəfli HD ekran */}
      {[
        { pos: [0, 0, half] as [number, number, number], rot: 0 },
        { pos: [0, 0, -half] as [number, number, number], rot: Math.PI },
        { pos: [half, 0, 0] as [number, number, number], rot: Math.PI / 2 },
        { pos: [-half, 0, 0] as [number, number, number], rot: -Math.PI / 2 },
      ].map((s, i) => (
        <mesh key={i} position={s.pos} rotation-y={s.rot}>
          <planeGeometry args={[screenW - 0.16, screenH - 0.16]} />
          <meshBasicMaterial map={screenTex} color="#cfd6e2" />
        </mesh>
      ))}

      {/* Alt və üst dairəvi LED halqası */}
      <mesh position={[0, -(screenH / 2 + 0.45), 0]}>
        <cylinderGeometry args={[3.15, 3.05, 0.45, 32, 1, true]} />
        <meshBasicMaterial map={tickerTex} color="#c5ccd8" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Basketbol arenası oyun sahəsi: laklı parket, səbətlər, hakim masası, Jumbotron */
export function BasketballCourt({ venue }: { venue: VenueData }) {
  const { map: courtMap, roughnessMap: courtRough } = useMemo(() => getBasketballCourtTextures(), []);
  const netMat = useMemo(() => {
    const tex = getNetAlphaTexture().clone();
    tex.needsUpdate = true;
    tex.repeat.set(10, 4);
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: '#f8fafc',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, []);

  const adMat = useMemo(() => {
    const tex = createRibbonTexture(venue.match.ribbonText, '#d4a13e').clone();
    tex.needsUpdate = true;
    tex.repeat.set(2, 1);
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: '#bec6d4',
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }, [venue.match.ribbonText]);

  useEffect(() => {
    return () => {
      netMat.map?.dispose();
      netMat.dispose();
      adMat.map?.dispose();
      adMat.dispose();
    };
  }, [netMat, adMat]);

  return (
    <group>
      {/* Dairəvi kasa içi tünd arena döşəməsi */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, 0]} receiveShadow>
        <circleGeometry args={[venue.bowl.innerA + 2, 72]} />
        <meshStandardMaterial color="#0c111d" roughness={0.75} metalness={0.12} />
      </mesh>

      {/* Laklı ağcaqayın parket + FIBA xətləri (34m x 21.25m) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.08, 0]} receiveShadow>
        <planeGeometry args={[34, 21.25]} />
        <meshStandardMaterial
          map={courtMap}
          roughnessMap={courtRough}
          roughness={0.65}
          metalness={0.08}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* 3D Səbətlər */}
      <group position={[0, 0.08, 0]}>
        <BasketballHoop side={-1} netMat={netMat} />
        <BasketballHoop side={1} netMat={netMat} />
      </group>

      {/* Hakim masası və komanda skamyaları */}
      <group position={[0, 0.08, -9.8]}>
        <mesh position={[0, 0.42, 0]} material={padMat} castShadow>
          <boxGeometry args={[7.2, 0.84, 0.9]} />
        </mesh>
        <mesh position={[0, 0.42, 0.51]} material={adMat}>
          <planeGeometry args={[7.0, 0.72]} />
        </mesh>
        {[-8.2, 8.2].map((bx) => (
          <mesh key={bx} position={[bx, 0.38, -0.3]} material={steelMat} castShadow>
            <boxGeometry args={[6.4, 0.45, 0.65]} />
          </mesh>
        ))}
      </group>

      {/* Qarşı kənar LED reklam lövhəsi */}
      <group position={[0, 0.48, 9.9]} rotation-y={Math.PI}>
        <mesh material={padMat}>
          <boxGeometry args={[24, 0.8, 0.16]} />
        </mesh>
        <mesh position={[0, 0, 0.14]} material={adMat}>
          <planeGeometry args={[23.8, 0.72]} />
        </mesh>
      </group>

      {/* Asma 4-tərəfli Jumbotron */}
      <CenterJumbotron venue={venue} />
    </group>
  );
}
