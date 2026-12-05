import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { VenueData } from '../../../types';
import { createRibbonTexture, getNetAlphaTexture, getVolleyballCourtTextures } from '../textures';

const postPadMat = new THREE.MeshStandardMaterial({ color: '#172554', roughness: 0.62, metalness: 0.12 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.75 });
const tapeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45 });
const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });

/** Qırmızı-ağ zolaqlı voleybol antenası (yan xətlərin üzərində) */
function Antenna({ z }: { z: number }) {
  const segs = 10;
  const totalH = 1.8;
  const segH = totalH / segs;
  const baseY = 1.43;
  return (
    <group position={[0, baseY, z]}>
      {Array.from({ length: segs }, (_, i) => (
        <mesh key={i} position={[0, segH * (i + 0.5), 0]} material={i % 2 === 0 ? redMat : whiteMat}>
          <cylinderGeometry args={[0.011, 0.011, segH, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/** FIVB Voleybol meydançası: Taraflex örtük, real tor + antenalar, hakim qülləsi, asma işıq halqası */
export function VolleyballCourt({ venue }: { venue: VenueData }) {
  const { map: courtMap, roughnessMap: courtRough } = useMemo(() => getVolleyballCourtTextures(), []);

  const netMat = useMemo(() => {
    const tex = getNetAlphaTexture().clone();
    tex.needsUpdate = true;
    tex.repeat.set(95, 10);
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, []);

  const ringTex = useMemo(() => {
    const tex = createRibbonTexture(venue.match.ribbonText, '#38bdf8').clone();
    tex.needsUpdate = true;
    tex.repeat.set(3, 1);
    return tex;
  }, [venue.match.ribbonText]);

  const adMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: ringTex,
        color: '#bec6d4',
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [ringTex],
  );

  useEffect(() => {
    return () => {
      netMat.map?.dispose();
      netMat.dispose();
      ringTex.dispose();
      adMat.dispose();
    };
  }, [netMat, ringTex, adMat]);

  const netTopY = 2.43;
  const netH = 1.0;
  const netMidY = netTopY - netH / 2;
  const netWidth = 9.6;

  return (
    <group>
      {/* Dairəvi kasa içi tünd arena döşəməsi */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.0, 0]} receiveShadow>
        <circleGeometry args={[venue.bowl.innerA + 2, 72]} />
        <meshStandardMaterial color="#0c111d" roughness={0.78} metalness={0.1} />
      </mesh>

      {/* FIVB Taraflex iki-tonlu örtük (26m x 16.25m, oyun sahəsi 18m x 9m) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.08, 0]} receiveShadow>
        <planeGeometry args={[26, 16.25]} />
        <meshStandardMaterial
          map={courtMap}
          roughnessMap={courtRough}
          roughness={0.78}
          metalness={0.04}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Voleybol toru dirəkləri (z = ±5.25m) */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * 5.25]}>
          <mesh position={[0, 1.32, 0]} material={steelMat} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 2.64, 14]} />
          </mesh>
          {/* Qoruyucu yumşaq örtük */}
          <mesh position={[0, 1.05, 0]} material={postPadMat} castShadow>
            <cylinderGeometry args={[0.11, 0.11, 2.05, 14]} />
          </mesh>
        </group>
      ))}

      {/* Gərgin tor + ağ üst/alt lentlər + yan zolaqlar */}
      <mesh position={[0, netMidY, 0]} rotation-y={Math.PI / 2} material={netMat}>
        <planeGeometry args={[netWidth, netH]} />
      </mesh>
      <mesh position={[0, netTopY, 0]} material={tapeMat} castShadow>
        <boxGeometry args={[0.025, 0.075, netWidth]} />
      </mesh>
      <mesh position={[0, netTopY - netH, 0]} material={tapeMat}>
        <boxGeometry args={[0.02, 0.05, netWidth]} />
      </mesh>
      {[-4.5, 4.5].map((z) => (
        <mesh key={z} position={[0, netMidY, z]} material={tapeMat}>
          <boxGeometry args={[0.024, netH, 0.055]} />
        </mesh>
      ))}

      {/* Qırmızı-ağ şüşə-lif antenalar (yan xətlər üzərində z = ±4.5m) */}
      <Antenna z={-4.5} />
      <Antenna z={4.5} />

      {/* Baş hakim qülləsi (z = -5.75m) */}
      <group position={[0, 0, -5.85]}>
        <mesh position={[0, 0.65, 0]} material={steelMat} castShadow>
          <boxGeometry args={[0.7, 1.3, 0.7]} />
        </mesh>
        <mesh position={[0, 1.75, 0.3]} material={postPadMat} castShadow>
          <boxGeometry args={[0.72, 0.9, 0.08]} />
        </mesh>
      </group>

      {/* Komanda skamyaları və rəqəmsal perimetr lövhələri */}
      {[-6.5, 6.5].map((bx) => (
        <mesh key={bx} position={[bx, 0.35, -8.5]} material={steelMat} castShadow>
          <boxGeometry args={[5.4, 0.42, 0.6]} />
        </mesh>
      ))}
      <group position={[0, 0.44, 8.6]} rotation-y={Math.PI}>
        <mesh material={steelMat}>
          <boxGeometry args={[18, 0.76, 0.15]} />
        </mesh>
        <mesh position={[0, 0, 0.14]} material={adMat}>
          <planeGeometry args={[17.8, 0.68]} />
        </mesh>
      </group>

      {/* Asma dairəvi arena media / işıqlandırma halqası */}
      <group position={[0, 12.2, 0]}>
        <mesh rotation-x={Math.PI / 2} material={steelMat}>
          <torusGeometry args={[4.4, 0.16, 12, 48]} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[4.5, 4.5, 0.85, 48, 1, true]} />
          <meshBasicMaterial map={ringTex} color="#c2c8d4" side={THREE.DoubleSide} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((ang, i) => (
          <mesh key={i} position={[Math.cos(ang) * 4.2, 2.8, Math.sin(ang) * 4.2]} material={steelMat}>
            <cylinderGeometry args={[0.035, 0.035, 5.6, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
