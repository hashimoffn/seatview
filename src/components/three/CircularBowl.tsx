import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { bowlOutwardNormal, bowlPoint } from '../../data/stadium';
import type { VenueData } from '../../types';
import { buildSweptRingGeometry, type ProfilePoint } from './geometries';
import { createRibbonTexture, getConcreteTexture } from './textures';

const dummy = new THREE.Object3D();

/**
 * Bütün 360° dairəvi/oval iki-yaruslu stadion memarlığı:
 *  - Vahid pilləli beton kasa (Aşağı + Yuxarı yarus + konsol çıxıntı + xarici divar)
 *  - 360° VIP şüşə lojalar zolağı və işıqlı LED media lentası
 *  - Xarici memari qabırğalar (InstancedMesh) və incə işıqlı fasad örtüyü
 *  - Qövsvari konsol dam + radial polad fermalar + daxili LED projektor halqası
 *  - Qapalı arenalar üçün (Basketbol/Voleybol) yalnız içəridən görünən akustik günbəz (BackSide)
 *  - Sektorlararası pilləkən keçidlərində zərif addım işıqları
 */
export function CircularBowl({ venue }: { venue: VenueData }) {
  const { bowl, match } = venue;
  const [lower, upper] = bowl.tiers;

  // 1) 2-yaruslu pilləli kasa + xarici gövdə profili
  const bowlGeo = useMemo(() => {
    const pts: ProfilePoint[] = [];
    // Ön məhəccər divarı (meydança kənarı)
    pts.push({ d: -0.25, y: 0 });
    pts.push({ d: -0.25, y: lower.startY + 0.55 });
    pts.push({ d: 0.15, y: lower.startY + 0.55 });
    pts.push({ d: 0.15, y: lower.startY });

    // Aşağı yarus pillələri
    for (let r = 0; r < lower.rows; r++) {
      const y = lower.startY + r * lower.rowHeight;
      const dEnd = lower.startD + (r + 1) * lower.rowDepth;
      pts.push({ d: dEnd, y });
      if (r < lower.rows - 1) pts.push({ d: dEnd, y: y + lower.rowHeight });
    }

    // Orta keçid (concourse) və VIP arxa divar
    const lowerTopY = lower.startY + (lower.rows - 1) * lower.rowHeight;
    pts.push({ d: bowl.concourseD, y: lowerTopY });
    pts.push({ d: bowl.concourseD, y: upper.startY - 0.85 });

    // Yuxarı yarus konsol çıxıntısı (alt səth -> ön parapet -> ilk pillə)
    pts.push({ d: upper.startD - 0.5, y: upper.startY - 0.85 });
    pts.push({ d: upper.startD - 0.5, y: upper.startY + 0.72 });
    pts.push({ d: upper.startD - 0.15, y: upper.startY + 0.72 });
    pts.push({ d: upper.startD - 0.15, y: upper.startY });

    // Yuxarı yarus pillələri
    for (let r = 0; r < upper.rows; r++) {
      const y = upper.startY + r * upper.rowHeight;
      const dEnd = upper.startD + (r + 1) * upper.rowDepth;
      pts.push({ d: dEnd, y });
      if (r < upper.rows - 1) pts.push({ d: dEnd, y: y + upper.rowHeight });
    }

    // Arxa qalereya və qövsvari xarici qabıq (alt qapaq yoxdur ki, meydança döşəməsi ilə Z-fighting olmasın)
    const upperTopY = upper.startY + (upper.rows - 1) * upper.rowHeight;
    pts.push({ d: bowl.outerD, y: upperTopY });
    pts.push({ d: bowl.outerD, y: bowl.parapetY });
    pts.push({ d: bowl.outerD + 1.2, y: bowl.parapetY });
    pts.push({ d: bowl.roofOuterD, y: bowl.parapetY * 0.62 });
    pts.push({ d: bowl.outerD + 1.4, y: -0.35 });

    return buildSweptRingGeometry(bowl, pts, 84, 32);
  }, [bowl, lower, upper]);

  // 2) 360° Orta Yarus LED Media Lentası (konsol önündən aydın aralı — Z-fighting yoxdur)
  const ribbonGeo = useMemo(() => {
    const d = upper.startD - 0.72;
    const h = bowl.indoor ? 0.68 : 1.0;
    const y0 = upper.startY - 0.72;
    return buildSweptRingGeometry(
      bowl,
      [
        { d, y: y0, v: 0 },
        { d, y: y0 + h, v: 1 },
      ],
      84,
      1,
    );
  }, [bowl, upper]);

  // 3) Orta Yarus VIP Şüşə Lojalar zolağı (divardan 0.4m aralı)
  const skyboxGlassGeo = useMemo(() => {
    const d = bowl.concourseD - 0.42;
    const lowerTopY = lower.startY + (lower.rows - 1) * lower.rowHeight;
    return buildSweptRingGeometry(
      bowl,
      [
        { d, y: lowerTopY + 0.5, v: 0 },
        { d, y: upper.startY - 1.0, v: 1 },
      ],
      72,
      12,
    );
  }, [bowl, lower, upper]);

  // 4) Qövsvari konsol dam örtüyü (üst + alt qalın qabıq)
  const roofGeo = useMemo(() => {
    const dIn = bowl.roofInnerD;
    const dOut = bowl.roofOuterD + 0.6;
    const yIn = bowl.roofInnerY;
    const yOut = bowl.roofOuterY;
    const dMid = (dIn + dOut) * 0.5;
    const yMid = (yIn + yOut) * 0.5 + (bowl.indoor ? 1.1 : 1.6);
    const thick = bowl.indoor ? 0.55 : 0.9;

    const pts: ProfilePoint[] = [
      { d: dOut, y: yOut },
      { d: dMid, y: yMid },
      { d: dIn, y: yIn },
      { d: dIn, y: yIn + thick },
      { d: dMid, y: yMid + thick },
      { d: dOut, y: yOut + thick * 1.15 },
      { d: dOut, y: yOut },
    ];
    return buildSweptRingGeometry(bowl, pts, 84, 24);
  }, [bowl]);

  // 5) Damın daxili yarımşəffaf polikarbonat halqası (roofGeo ilə kəsişmir)
  const innerGlassRoofGeo = useMemo(() => {
    const dIn = bowl.roofInnerD - (bowl.indoor ? 2.0 : 4.2);
    const dOut = bowl.roofInnerD - 0.12;
    const yIn = bowl.roofInnerY + 0.45;
    const yOut = bowl.roofInnerY + 0.25;
    return buildSweptRingGeometry(
      bowl,
      [
        { d: dIn, y: yIn, v: 0 },
        { d: dOut, y: yOut, v: 1 },
      ],
      84,
      12,
    );
  }, [bowl]);

  // 6) Damın daxili kənarındakı LED Projektor İşıq Halqası (damdan aydın aralı)
  const floodRingGeo = useMemo(() => {
    const d = bowl.roofInnerD - 0.28;
    const y = bowl.roofInnerY - 0.2;
    const h = bowl.indoor ? 0.24 : 0.48;
    return buildSweptRingGeometry(
      bowl,
      [
        { d, y: y - h, v: 0 },
        { d, y, v: 1 },
      ],
      84,
      24,
    );
  }, [bowl]);

  // 7) Qapalı arenalar üçün (Basketbol/Voleybol): yalnız içəridən görünən tünd akustik günbəz
  //    Orbit rejimində yuxarıdan baxanda tam şəffafdır (BackSide), POV-da başı qaldıranda dam görünür!
  const indoorCeilingGeo = useMemo(() => {
    if (!bowl.indoor) return null;
    const segs = 64;
    const positions: number[] = [];
    const indices: number[] = [];
    const domeY = bowl.roofInnerY + 3.2;
    // Mərkəz təpə nöqtəsi (index 0)
    positions.push(0, domeY, 0);
    // Kənar halqa (index 1..segs+1)
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const [x, z] = bowlPoint(bowl, th, bowl.roofInnerD + 0.5);
      positions.push(x, bowl.roofInnerY + 0.4, z);
    }
    // Yuxarıdan baxanda front-face, aşağıdan baxanda back-face olacaq ardıcıllıq;
    // Material THREE.BackSide olduğuna görə yalnız aşağıdan (içəridən) görünür!
    for (let i = 0; i < segs; i++) {
      indices.push(0, i + 2, i + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [bowl]);

  // 8) Xarici memari fasad qabırğaları (72 ədəd — InstancedMesh) + radial dam fermaları (36 ədəd)
  const ribCount = 72;
  const trussCount = 36;
  const ribMeshRef = useRef<THREE.InstancedMesh>(null!);
  const trussMeshRef = useRef<THREE.InstancedMesh>(null!);
  const aisleLightRef = useRef<THREE.InstancedMesh>(null!);

  const ribGeo = useMemo(() => new THREE.BoxGeometry(0.32, bowl.roofOuterY * 0.96, 1.35), [bowl.roofOuterY]);
  const trussLength = useMemo(
    () => Math.hypot(bowl.roofOuterD - bowl.roofInnerD + 1.5, bowl.roofInnerY - bowl.roofOuterY),
    [bowl],
  );
  const trussGeo = useMemo(
    () => new THREE.BoxGeometry(bowl.indoor ? 0.24 : 0.42, bowl.indoor ? 0.45 : 0.85, trussLength),
    [bowl.indoor, trussLength],
  );
  const aisleLampGeo = useMemo(() => new THREE.BoxGeometry(0.18, 0.06, 0.08), []);

  const aisleCount = bowl.wedges * (lower.rows + upper.rows);

  useLayoutEffect(() => {
    // Fasad qabırğaları
    const ribMesh = ribMeshRef.current;
    for (let i = 0; i < ribCount; i++) {
      const th = (i / ribCount) * Math.PI * 2;
      const [x, z] = bowlPoint(bowl, th, bowl.roofOuterD - 0.15);
      const [nx, nz] = bowlOutwardNormal(bowl, th, bowl.roofOuterD);
      dummy.position.set(x, bowl.roofOuterY * 0.5, z);
      dummy.rotation.set(0, Math.atan2(nx, nz), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ribMesh.setMatrixAt(i, dummy.matrix);
    }
    ribMesh.instanceMatrix.needsUpdate = true;

    // Radial dam fermaları
    const trussMesh = trussMeshRef.current;
    const dMid = (bowl.roofInnerD + bowl.roofOuterD) * 0.5;
    const yMid = (bowl.roofInnerY + bowl.roofOuterY) * 0.5 - 0.1;
    const pitchAngle = Math.atan2(bowl.roofInnerY - bowl.roofOuterY, bowl.roofOuterD - bowl.roofInnerD);
    for (let i = 0; i < trussCount; i++) {
      const th = (i / trussCount) * Math.PI * 2;
      const [x, z] = bowlPoint(bowl, th, dMid);
      const [nx, nz] = bowlOutwardNormal(bowl, th, dMid);
      dummy.position.set(x, yMid, z);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(pitchAngle, Math.atan2(nx, nz), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trussMesh.setMatrixAt(i, dummy.matrix);
    }
    trussMesh.instanceMatrix.needsUpdate = true;

    // Sektorlararası pilləkən LED işıqları (real arena atmosferi)
    const aisleMesh = aisleLightRef.current;
    let idx = 0;
    const stepAngle = (Math.PI * 2) / bowl.wedges;
    for (const tier of bowl.tiers) {
      for (let w = 0; w < bowl.wedges; w++) {
        const th = w * stepAngle;
        for (let r = 0; r < tier.rows; r++) {
          const d = tier.startD + r * tier.rowDepth + 0.1;
          const y = tier.startY + r * tier.rowHeight + 0.06;
          const [x, z] = bowlPoint(bowl, th, d);
          const [nx, nz] = bowlOutwardNormal(bowl, th, d);
          dummy.position.set(x, y, z);
          dummy.rotation.order = 'XYZ';
          dummy.rotation.set(0, Math.atan2(nx, nz), 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          aisleMesh.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    aisleMesh.instanceMatrix.needsUpdate = true;
  }, [bowl, ribCount, trussCount]);

  // Teksturlar və təmizlik
  const concreteTex = useMemo(() => getConcreteTexture(), []);
  const ribbonTex = useMemo(() => createRibbonTexture(match.ribbonText, '#d4a13e'), [match.ribbonText]);

  useEffect(() => {
    return () => {
      bowlGeo.dispose();
      ribbonGeo.dispose();
      skyboxGlassGeo.dispose();
      roofGeo.dispose();
      innerGlassRoofGeo.dispose();
      floodRingGeo.dispose();
      indoorCeilingGeo?.dispose();
      ribGeo.dispose();
      trussGeo.dispose();
      aisleLampGeo.dispose();
    };
  }, [
    bowlGeo,
    ribbonGeo,
    skyboxGlassGeo,
    roofGeo,
    innerGlassRoofGeo,
    floodRingGeo,
    indoorCeilingGeo,
    ribGeo,
    trussGeo,
    aisleLampGeo,
  ]);

  return (
    <group>
      {/* 360° İki-Yaruslu Memari Beton Kasa */}
      <mesh geometry={bowlGeo}>
        <meshStandardMaterial map={concreteTex} color="#a6b0c0" roughness={0.86} metalness={0.08} />
      </mesh>

      {/* 360° Orta Yarus LED Media Lentası (sakit parlaqlıq) */}
      <mesh geometry={ribbonGeo}>
        <meshBasicMaterial map={ribbonTex} color="#b8c0cf" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>

      {/* Orta Yarus VIP Şüşə Lojalar */}
      <mesh geometry={skyboxGlassGeo}>
        <meshPhongMaterial color="#162033" emissive="#22170c" emissiveIntensity={0.35} shininess={70} specular="#475569" />
      </mesh>

      {/* Qövsvari Konsol Dam */}
      <mesh geometry={roofGeo}>
        <meshStandardMaterial color="#181d27" roughness={0.5} metalness={0.48} />
      </mesh>

      {/* Damın Daxili Polikarbonat Halqası */}
      <mesh geometry={innerGlassRoofGeo}>
        <meshBasicMaterial
          color="#94a3b8"
          transparent
          opacity={0.16}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Damın Daxili LED Projektor Halqası (yumşaq isti işıq) */}
      <mesh geometry={floodRingGeo}>
        <meshBasicMaterial color="#e5dac5" />
      </mesh>

      {/* Qapalı arena akustik tavan günbəzi (yalnız içəridən görünür) */}
      {indoorCeilingGeo && (
        <mesh geometry={indoorCeilingGeo}>
          <meshBasicMaterial color="#0b0f18" side={THREE.BackSide} />
        </mesh>
      )}

      {/* Xarici Fasad Qabırğaları */}
      <instancedMesh ref={ribMeshRef} args={[ribGeo, undefined, ribCount]}>
        <meshPhongMaterial color="#272e3d" shininess={45} specular="#475569" />
      </instancedMesh>

      {/* Radial Dam Polad Fermaları */}
      <instancedMesh ref={trussMeshRef} args={[trussGeo, undefined, trussCount]}>
        <meshPhongMaterial color="#334155" shininess={50} specular="#475569" />
      </instancedMesh>

      {/* Pilləkən Keçid Addım İşıqları */}
      <instancedMesh ref={aisleLightRef} args={[aisleLampGeo, undefined, aisleCount]}>
        <meshBasicMaterial color="#c9aa70" />
      </instancedMesh>
    </group>
  );
}
