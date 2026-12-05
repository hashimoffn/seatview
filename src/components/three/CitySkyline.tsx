import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bowlPoint } from '../../data/stadium';
import type { BowlSpec, VenueData } from '../../types';
import { getCityFacadeTextures, getCityGroundTexture, getCityMistTexture } from './textures';

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();
const noRaycast = () => null;

/**
 * Bina gövdəsi həndəsəsi: yan üzlərin UV-si hündürlük qrupuna uyğunlaşdırılır,
 * dam üzü isə teksturda tam qaranlıq küncə (0.02, 0.98) yönəldilir.
 */
function createBuildingGeometry(uScale: number, vScale: number) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    if (i >= 8 && i < 16) {
      uv.setXY(i, 0.02, 0.98);
    } else {
      uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
    }
  }
  uv.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

const LOW_GEO = createBuildingGeometry(0.65, 0.45);
const MID_GEO = createBuildingGeometry(0.8, 0.85);
const TALL_GEO = createBuildingGeometry(0.9, 1.45);
const CROWN_GEO = new THREE.BoxGeometry(1, 1, 1);
const BEACON_GEO = new THREE.BoxGeometry(1, 1, 1);
const LAMP_GEO = new THREE.SphereGeometry(1, 6, 5);

let cachedBuildingMat: THREE.MeshLambertMaterial | null = null;
function getBuildingMaterial() {
  if (cachedBuildingMat) return cachedBuildingMat;
  const { map, emissiveMap } = getCityFacadeTextures();
  cachedBuildingMat = new THREE.MeshLambertMaterial({
    map,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap,
    emissiveIntensity: 0.72,
  });
  return cachedBuildingMat;
}

interface BuildingItem {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  tier: 'low' | 'mid' | 'tall';
  tint: string;
  hasCrown: boolean;
  crownColor: string;
  hasBeacon: boolean;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Stadionun kənarında toqquşmayan, sabit işıqlı şəhər kvartalları:
 *  - Hər xananın içində cəmi 1 aydın aralıqlı bina (Z-fighting və üzlərin kəsişməsi sıfırdır)
 *  - Dam tacları binanın üstündən +0.12m aralı qoyulur (titrəmə olmur)
 *  - Binaların arasında 3 qatlı yumşaq duman layı stadionu ön plana çıxarır
 */
function generateCityLayout(bowl: BowlSpec, seed: number) {
  const rand = mulberry32(seed);
  const outerA = bowl.innerA + bowl.roofOuterD;
  const outerB = bowl.innerB + bowl.roofOuterD;
  const roofH = bowl.roofInnerY;
  const unit = outerA;

  const buildings: BuildingItem[] = [];
  const tints = ['#aeb9cc', '#bac5d6', '#9faec4', '#c2cad8', '#98a8c0'];
  const crownColors = ['#c9a86b', '#7fa9cc', '#b8c4d6'];

  // Geniş, təmiz kvartal addımı — heç bir bina qonşusuna toxunmur
  const cellStep = unit * 0.29;
  const maxExtentX = outerA * 3.7;
  const maxExtentZ = outerB * 3.8;
  const cols = Math.floor(maxExtentX / cellStep);
  const rows = Math.floor(maxExtentZ / cellStep);

  const clusterAngles = [-2.45, -0.85, 2.35, 0.35];
  const clusterBoost = (th: number) => {
    let best = 0;
    for (const ca of clusterAngles) {
      const diff = Math.atan2(Math.sin(th - ca), Math.cos(th - ca));
      const v = Math.exp(-(diff * diff) / 0.38);
      if (v > best) best = v;
    }
    return best;
  };

  for (let ix = -cols; ix <= cols; ix++) {
    for (let iz = -rows; iz <= rows; iz++) {
      // Hər 4-cü xətt prospekt kimi açıq qalır
      const isAvenueX = ix !== 0 && Math.abs(ix) % 4 === 0;
      const isAvenueZ = iz !== 0 && Math.abs(iz) % 4 === 0;
      if (isAvenueX && isAvenueZ) continue;

      const cx = ix * cellStep;
      const cz = iz * cellStep;

      const ellipDist = Math.hypot(cx / outerA, cz / outerB);
      if (ellipDist < 1.2 || ellipDist > 3.6) continue;
      if (ellipDist > 1.55 && rand() < 0.14) continue;

      const th = Math.atan2(cz, cx);
      const boost = clusterBoost(th);
      const frontFactor = Math.max(0, Math.cos(th - 0.9));

      // Maksimum ölçü cellStep * 0.72 -> qonşu binalar arasında həmişə ən az 28% təmiz məsafə!
      const w = cellStep * (0.48 + rand() * 0.22);
      const d = cellStep * (0.48 + rand() * 0.22);
      const bx = cx + (rand() - 0.5) * cellStep * 0.08;
      const bz = cz + (rand() - 0.5) * cellStep * 0.08;

      const padDist = Math.hypot(bx / (outerA + w * 0.7), bz / (outerB + d * 0.7));
      if (padDist < 1.09) continue;

      let hRatio: number;
      if (ellipDist < 1.62) {
        hRatio = 0.26 + rand() * 0.34;
      } else if (ellipDist < 2.25) {
        hRatio = 0.5 + rand() * 0.52 + boost * 0.16;
      } else {
        hRatio = 0.76 + rand() * 0.78 + boost * 0.55;
      }

      const frontCap = 1 - frontFactor * (ellipDist < 1.85 ? 0.28 : 0.36);
      const h = roofH * hRatio * frontCap;
      const tier: 'low' | 'mid' | 'tall' =
        h < roofH * 0.7 ? 'low' : h < roofH * 1.28 ? 'mid' : 'tall';

      buildings.push({
        x: bx,
        z: bz,
        w,
        d,
        h,
        rotY: 0,
        tier,
        tint: tints[Math.floor(rand() * tints.length)],
        hasCrown: tier !== 'low' && rand() < (tier === 'tall' ? 0.58 : 0.24),
        crownColor: crownColors[Math.floor(rand() * crownColors.length)],
        hasBeacon: tier === 'tall' && h > roofH * 1.6,
      });
    }
  }

  // Stadion bulvarının sakit fənərləri
  const lampCount = 48;
  const lamps: [number, number, number][] = [];
  const plazaOffset = bowl.roofOuterD + unit * 0.08;
  const lampY = bowl.indoor ? 1.8 : 3.2;
  for (let i = 0; i < lampCount; i++) {
    const th = (i / lampCount) * Math.PI * 2;
    const [lx, lz] = bowlPoint(bowl, th, plazaOffset);
    lamps.push([lx, lampY, lz]);
  }

  return {
    low: buildings.filter((b) => b.tier === 'low'),
    mid: buildings.filter((b) => b.tier === 'mid'),
    tall: buildings.filter((b) => b.tier === 'tall'),
    crowns: buildings.filter((b) => b.hasCrown),
    beacons: buildings.filter((b) => b.hasBeacon),
    lamps,
    plazaRadiusA: outerA * 1.14,
    plazaRadiusB: outerB * 1.14,
    mistRadiusA: outerA * 3.85,
    mistRadiusB: outerB * 3.85,
    mistHeights: [roofH * 0.14, roofH * 0.34, roofH * 0.58] as const,
    groundSize: outerA * 9.5,
    lampScale: bowl.indoor ? 0.15 : 0.32,
    crownHeight: bowl.indoor ? 0.3 : 0.55,
  };
}

function BuildingGroup({
  items,
  geometry,
  material,
}: {
  items: BuildingItem[];
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}) {
  const ref = useRef<THREE.InstancedMesh>(null!);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || !items.length) return;
    items.forEach((b, i) => {
      dummy.position.set(b.x, -0.35, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.w, b.h + 0.35, b.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor.set(b.tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);

  if (!items.length) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      raycast={noRaycast}
      frustumCulled={false}
    />
  );
}

/**
 * Stadionun kənarında sabit işıqlı şəhər məhəllələri + binalar arası 3 qatlı duman layı.
 */
export function CitySkyline({ venue }: { venue: VenueData }) {
  const seed = venue.sport === 'football' ? 1101 : venue.sport === 'basketball' ? 2202 : 3303;
  const layout = useMemo(() => generateCityLayout(venue.bowl, seed), [venue.bowl, seed]);
  const buildingMat = useMemo(() => getBuildingMaterial(), []);
  const groundTex = useMemo(() => getCityGroundTexture(), []);
  const mistTex = useMemo(() => getCityMistTexture(), []);

  const crownRef = useRef<THREE.InstancedMesh>(null!);
  const beaconRef = useRef<THREE.InstancedMesh>(null!);
  const lampRef = useRef<THREE.InstancedMesh>(null!);

  useLayoutEffect(() => {
    // Dam tacları binanın üstündən +0.14m yüksəkdə (heç bir Z-fighting yoxdur)
    if (crownRef.current && layout.crowns.length) {
      layout.crowns.forEach((b, i) => {
        dummy.position.set(b.x, b.h + layout.crownHeight * 0.5 + 0.14, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.w * 0.88, layout.crownHeight, b.d * 0.88);
        dummy.updateMatrix();
        crownRef.current.setMatrixAt(i, dummy.matrix);
        crownRef.current.setColorAt(i, tmpColor.set(b.crownColor));
      });
      crownRef.current.instanceMatrix.needsUpdate = true;
      if (crownRef.current.instanceColor) crownRef.current.instanceColor.needsUpdate = true;
    }

    if (beaconRef.current && layout.beacons.length) {
      const s = layout.lampScale * 1.1;
      layout.beacons.forEach((b, i) => {
        dummy.position.set(b.x, b.h + layout.crownHeight + s * 1.6 + 0.2, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        beaconRef.current.setMatrixAt(i, dummy.matrix);
      });
      beaconRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lampRef.current && layout.lamps.length) {
      const s = layout.lampScale;
      layout.lamps.forEach(([x, y, z], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s * 0.72, s);
        dummy.updateMatrix();
        lampRef.current.setMatrixAt(i, dummy.matrix);
      });
      lampRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [layout]);

  return (
    <group>
      {/* Tək şəhər döşəməsi (y = -0.35 — stadion döşəməsindən tam ayrı) */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.35, 0]} raycast={noRaycast}>
        <planeGeometry args={[layout.groundSize, layout.groundSize]} />
        <meshLambertMaterial map={groundTex} />
      </mesh>

      {/* Stadion ətrafı memari meydan (y = -0.20) */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.2, 0]}
        scale={[layout.plazaRadiusA, layout.plazaRadiusB, 1]}
        raycast={noRaycast}
      >
        <circleGeometry args={[1, 72]} />
        <meshLambertMaterial color="#121826" />
      </mesh>

      {/* Sakit qızılı bulvar xətti (y = -0.10) */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.1, 0]}
        scale={[layout.plazaRadiusA * 0.96, layout.plazaRadiusB * 0.96, 1]}
        raycast={noRaycast}
      >
        <ringGeometry args={[0.988, 1.0, 84]} />
        <meshBasicMaterial color="#c9a45c" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      {/* 3 hündürlük qrupu üzrə toqquşmayan, sabit işıqlı şəhər binaları */}
      <BuildingGroup items={layout.low} geometry={LOW_GEO} material={buildingMat} />
      <BuildingGroup items={layout.mid} geometry={MID_GEO} material={buildingMat} />
      <BuildingGroup items={layout.tall} geometry={TALL_GEO} material={buildingMat} />

      {/* Hündür binaların sakit memari işıq tacları */}
      {layout.crowns.length > 0 && (
        <instancedMesh
          ref={crownRef}
          args={[CROWN_GEO, undefined, layout.crowns.length]}
          raycast={noRaycast}
          frustumCulled={false}
        >
          <meshBasicMaterial />
        </instancedMesh>
      )}

      {/* Ən hündür qüllələrdə kiçik qırmızı aviasiya işıqları */}
      {layout.beacons.length > 0 && (
        <instancedMesh
          ref={beaconRef}
          args={[BEACON_GEO, undefined, layout.beacons.length]}
          raycast={noRaycast}
          frustumCulled={false}
        >
          <meshBasicMaterial color="#dc2626" />
        </instancedMesh>
      )}

      {/* Stadion bulvarının yumşaq fənərləri */}
      <instancedMesh
        ref={lampRef}
        args={[LAMP_GEO, undefined, layout.lamps.length]}
        raycast={noRaycast}
        frustumCulled={false}
      >
        <meshBasicMaterial color="#d9bc86" />
      </instancedMesh>

      {/* Binaların arasında üzən 3 qatlı duman layı (stadionun üzəri tam açıq və təmiz qalır) */}
      {layout.mistHeights.map((my, idx) => (
        <mesh
          key={idx}
          rotation-x={-Math.PI / 2}
          position={[0, my, 0]}
          scale={[layout.mistRadiusA * 2, layout.mistRadiusB * 2, 1]}
          raycast={noRaycast}
          renderOrder={1}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={mistTex}
            transparent
            opacity={idx === 0 ? 0.85 : idx === 1 ? 0.62 : 0.42}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
