import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bowlPoint } from '../../data/stadium';
import type { BowlSpec, VenueData } from '../../types';
import { getCityFacadeTextures, getCityGroundTexture } from './textures';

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

const LOW_GEO = createBuildingGeometry(0.75, 0.55);
const MID_GEO = createBuildingGeometry(0.9, 1.05);
const TALL_GEO = createBuildingGeometry(1.0, 1.85);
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
    emissiveIntensity: 1.9,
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
 * Stadionun kənarındakı bütün boş əraziləri dolduran sıx, nizamlı gecə şəhər məhəllələri:
 *  - Stadion ətrafında dar təmiz bulvar meydanı (r = 1.00..1.14) — stadion binalarla toqquşmur
 *  - Dərhal bulvar kənarından etibarən nizamlı şəhər kvartalları (~280–340 işıqlı bina)
 *  - Hündürlük amfiteatr qaydası: stadiona yaxın binalar damdan alçaqdır (0.28x–0.65x),
 *    uzaqlaşdıqca orta və hündür tac işıqlı göydələnlər yüksəlir — stadion heç vaxt itmir!
 */
function generateCityLayout(bowl: BowlSpec, seed: number) {
  const rand = mulberry32(seed);
  const outerA = bowl.innerA + bowl.roofOuterD;
  const outerB = bowl.innerB + bowl.roofOuterD;
  const roofH = bowl.roofInnerY;
  const unit = outerA;

  const buildings: BuildingItem[] = [];
  const tints = ['#d0daeb', '#dfe6f2', '#c0cde0', '#e6e8ef', '#b8c8e0'];
  const crownColors = ['#f6cd7b', '#8ecbff', '#f1f5f9'];

  // Şəhər kvartal addımı (prospekt + məhəllə)
  const cellStep = unit * 0.27;
  const maxExtentX = outerA * 3.85;
  const maxExtentZ = outerB * 3.95;
  const cols = Math.floor(maxExtentX / cellStep);
  const rows = Math.floor(maxExtentZ / cellStep);

  // Kənar künclərdə göydələn klasterləri
  const clusterAngles = [-2.45, -0.85, 2.35, 0.35];
  const clusterBoost = (th: number) => {
    let best = 0;
    for (const ca of clusterAngles) {
      const diff = Math.atan2(Math.sin(th - ca), Math.cos(th - ca));
      const v = Math.exp(-(diff * diff) / 0.36);
      if (v > best) best = v;
    }
    return best;
  };

  for (let ix = -cols; ix <= cols; ix++) {
    for (let iz = -rows; iz <= rows; iz++) {
      // Hər 4-cü zolaq geniş şəhər prospekti kimi boş qalır (kvartalları səliqəli bölür)
      const isAvenueX = ix !== 0 && Math.abs(ix) % 4 === 0;
      const isAvenueZ = iz !== 0 && Math.abs(iz) % 4 === 0;
      if (isAvenueX && isAvenueZ) continue;

      const cx = ix * cellStep + (isAvenueX ? Math.sign(ix) * cellStep * 0.14 : 0);
      const cz = iz * cellStep + (isAvenueZ ? Math.sign(iz) * cellStep * 0.14 : 0);

      // Stadion mərkəzindən elliptik məsafə (1.0 = stadionun xarici divarı)
      const ellipDist = Math.hypot(cx / outerA, cz / outerB);
      if (ellipDist < 1.18 || ellipDist > 3.75) continue;

      // Şəhər parkı / açıq həyət üçün təsadüfi az sayda boşluq (~12%)
      if (ellipDist > 1.5 && rand() < 0.12) continue;

      const th = Math.atan2(cz, cx);
      const boost = clusterBoost(th);
      // Başlanğıc kamera tərəfdə (ön plan) binaları bir qədər alçaq saxla ki stadion tam açıq görünsün
      const frontFactor = Math.max(0, Math.cos(th - 0.9));

      // Kvartal daxilində 1 böyük və ya 2 qoşa bina
      const subCount = ellipDist < 2.2 && rand() < 0.42 ? 2 : 1;
      for (let sub = 0; sub < subCount; sub++) {
        let bx = cx;
        let bz = cz;
        let w: number;
        let d: number;

        if (subCount === 2) {
          const splitX = rand() < 0.5;
          const off = cellStep * 0.22 * (sub === 0 ? -1 : 1);
          bx = cx + (splitX ? off : (rand() - 0.5) * cellStep * 0.08);
          bz = cz + (splitX ? (rand() - 0.5) * cellStep * 0.08 : off);
          w = cellStep * (splitX ? 0.34 + rand() * 0.08 : 0.62 + rand() * 0.14);
          d = cellStep * (splitX ? 0.62 + rand() * 0.14 : 0.34 + rand() * 0.08);
        } else {
          bx = cx + (rand() - 0.5) * cellStep * 0.14;
          bz = cz + (rand() - 0.5) * cellStep * 0.14;
          w = cellStep * (0.56 + rand() * 0.24);
          d = cellStep * (0.56 + rand() * 0.24);
        }

        // Bina küncünün stadion bulvarına girmədiyini dəqiq yoxla
        const padDist = Math.hypot(bx / (outerA + w * 0.65), bz / (outerB + d * 0.65));
        if (padDist < 1.07) continue;

        // Məsafəyə görə pilləli hündürlük (stadionun yanında alçaq -> kənarlarda hündür)
        let hRatio: number;
        if (ellipDist < 1.58) {
          // Stadionun dərhal kənarı: həmişə stadion damından alçaq (0.28x - 0.62x)
          hRatio = 0.28 + rand() * 0.34;
        } else if (ellipDist < 2.25) {
          // Orta şəhər kvartalları (0.52x - 1.12x)
          hRatio = 0.52 + rand() * 0.56 + boost * 0.18;
        } else {
          // Xarici şəhər silueti və göydələnlər (0.85x - 2.05x)
          hRatio = 0.8 + rand() * 0.85 + boost * 0.65;
        }

        const frontCap = 1 - frontFactor * (ellipDist < 1.8 ? 0.25 : 0.35);
        const h = roofH * hRatio * frontCap;
        const tier: 'low' | 'mid' | 'tall' =
          h < roofH * 0.72 ? 'low' : h < roofH * 1.32 ? 'mid' : 'tall';

        buildings.push({
          x: bx,
          z: bz,
          w,
          d,
          h,
          rotY: (rand() - 0.5) * 0.06,
          tier,
          tint: tints[Math.floor(rand() * tints.length)],
          hasCrown: tier !== 'low' && rand() < (tier === 'tall' ? 0.72 : 0.3),
          crownColor: crownColors[Math.floor(rand() * crownColors.length)],
          hasBeacon: tier === 'tall' && h > roofH * 1.65,
        });
      }
    }
  }

  // Stadion ətrafı dairəvi bulvar fənərləri
  const lampCount = 56;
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
    plazaRadiusA: outerA * 1.13,
    plazaRadiusB: outerB * 1.13,
    groundSize: outerA * 9.5,
    lampScale: bowl.indoor ? 0.18 : 0.38,
    crownHeight: bowl.indoor ? 0.36 : 0.68,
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
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.w, b.h, b.d);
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
 * Hər üç stadionun kənarındakı boş əraziləri dolduran gecə işıqlı şəhər məhəllələri.
 */
export function CitySkyline({ venue }: { venue: VenueData }) {
  const seed = venue.sport === 'football' ? 1101 : venue.sport === 'basketball' ? 2202 : 3303;
  const layout = useMemo(() => generateCityLayout(venue.bowl, seed), [venue.bowl, seed]);
  const buildingMat = useMemo(() => getBuildingMaterial(), []);
  const groundTex = useMemo(() => getCityGroundTexture(), []);

  const crownRef = useRef<THREE.InstancedMesh>(null!);
  const beaconRef = useRef<THREE.InstancedMesh>(null!);
  const lampRef = useRef<THREE.InstancedMesh>(null!);

  useLayoutEffect(() => {
    if (crownRef.current && layout.crowns.length) {
      layout.crowns.forEach((b, i) => {
        dummy.position.set(b.x, b.h - layout.crownHeight * 0.5, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.w + 0.35, layout.crownHeight, b.d + 0.35);
        dummy.updateMatrix();
        crownRef.current.setMatrixAt(i, dummy.matrix);
        crownRef.current.setColorAt(i, tmpColor.set(b.crownColor));
      });
      crownRef.current.instanceMatrix.needsUpdate = true;
      if (crownRef.current.instanceColor) crownRef.current.instanceColor.needsUpdate = true;
    }

    if (beaconRef.current && layout.beacons.length) {
      const s = layout.lampScale * 1.15;
      layout.beacons.forEach((b, i) => {
        dummy.position.set(b.x, b.h + s * 1.3, b.z);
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
      {/* Gecə şəhər küçələri və məhəllə döşəməsi */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, 0]} raycast={noRaycast}>
        <planeGeometry args={[layout.groundSize, layout.groundSize]} />
        <meshLambertMaterial map={groundTex} />
      </mesh>

      {/* Stadion ətrafı memari meydan */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.015, 0]}
        scale={[layout.plazaRadiusA, layout.plazaRadiusB, 1]}
        raycast={noRaycast}
      >
        <circleGeometry args={[1, 72]} />
        <meshLambertMaterial color="#131926" />
      </mesh>

      {/* İşıqlı dairəvi bulvar xətti */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.004, 0]}
        scale={[layout.plazaRadiusA * 0.96, layout.plazaRadiusB * 0.96, 1]}
        raycast={noRaycast}
      >
        <ringGeometry args={[0.988, 1.0, 84]} />
        <meshBasicMaterial color="#e0b254" transparent opacity={0.5} />
      </mesh>

      {/* 3 hündürlük qrupu üzrə sıx işıqlı şəhər binaları */}
      <BuildingGroup items={layout.low} geometry={LOW_GEO} material={buildingMat} />
      <BuildingGroup items={layout.mid} geometry={MID_GEO} material={buildingMat} />
      <BuildingGroup items={layout.tall} geometry={TALL_GEO} material={buildingMat} />

      {/* Hündür binaların üst memari işıq tacları */}
      {layout.crowns.length > 0 && (
        <instancedMesh
          ref={crownRef}
          args={[CROWN_GEO, undefined, layout.crowns.length]}
          raycast={noRaycast}
          frustumCulled={false}
        >
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      )}

      {/* Ən hündür qüllələrdə qırmızı aviasiya işıqları */}
      {layout.beacons.length > 0 && (
        <instancedMesh
          ref={beaconRef}
          args={[BEACON_GEO, undefined, layout.beacons.length]}
          raycast={noRaycast}
          frustumCulled={false}
        >
          <meshBasicMaterial color="#ef4444" toneMapped={false} />
        </instancedMesh>
      )}

      {/* Stadion bulvarının isti işıq fənərləri */}
      <instancedMesh
        ref={lampRef}
        args={[LAMP_GEO, undefined, layout.lamps.length]}
        raycast={noRaycast}
        frustumCulled={false}
      >
        <meshBasicMaterial color="#ffe2a8" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
