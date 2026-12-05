import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bowlPoint } from '../../data/stadium';
import type { BowlSpec, Sector } from '../../types';

/**
 * İndeksli (indexed) həndəsələri indekslərini qoruyaraq birləşdirir.
 * Non-indexed çevirmədən qaçmaq GPU vertex cache performansını 3x artırır.
 */
function mergeIndexed(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepared = list.map((g) => {
    const clone = g.clone();
    if (!clone.index) {
      const count = clone.attributes.position.count;
      const idx = new Uint16Array(count);
      for (let i = 0; i < count; i++) idx[i] = i;
      clone.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    if (!clone.getAttribute('normal')) clone.computeVertexNormals();
    for (const key of Object.keys(clone.attributes)) {
      if (key !== 'position' && key !== 'normal') clone.deleteAttribute(key);
    }
    return clone;
  });
  const merged = mergeGeometries(prepared, false);
  prepared.forEach((g) => g.dispose());
  if (!merged) throw new Error('Həndəsə birləşdirilmədi');
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

/**
 * Qövsşəkilli erqonomik oturacaq söykənəcəyi (cəmi ~44 üçbucaq, hamar qövs normalları).
 * Ön tərəf -Z, arxa tərəf +Z istiqamətindədir.
 */
function createCurvedBackrest(): THREE.BufferGeometry {
  const cols = 4; // 4 seqmentli hamar qövs
  const width = 0.48;
  const height = 0.46;
  const thick = 0.048;
  const curveDepth = 0.075;
  const recline = 0.2; // ~11.5° arxaya meyil
  const baseY = 0.42;
  const baseZ = 0.16;

  const positions: number[] = [];
  const indices: number[] = [];

  // 4 qat x (cols+1) nöqtə: ön alt, ön üst, arxa üst, arxa alt
  const addRing = (yLocal: number, zOffset: number) => {
    const yRot = yLocal * Math.cos(recline) - zOffset * Math.sin(recline);
    const zRot = yLocal * Math.sin(recline) + zOffset * Math.cos(recline);
    const start = positions.length / 3;
    for (let i = 0; i <= cols; i++) {
      const u = (i / cols) * 2 - 1; // -1..+1
      const x = u * (width / 2);
      // Mərkəz (u=0) arxada (+curveDepth), kənarlar (u=±1) irəli sarılır
      const zCurve = (1 - u * u) * curveDepth;
      // Üst kənar künclərdə yüngül dairəviləşir
      const yShoulder = yLocal > 0.1 ? -u * u * 0.032 : 0;
      positions.push(x, baseY + yRot + yShoulder, baseZ + zRot + zCurve);
    }
    return start;
  };

  const frontBot = addRing(0, 0);
  const frontTop = addRing(height, 0);
  const backTop = addRing(height, thick);
  const backBot = addRing(0, thick);

  const connectStrip = (a: number, b: number) => {
    for (let i = 0; i < cols; i++) {
      const a0 = a + i;
      const a1 = a + i + 1;
      const b0 = b + i;
      const b1 = b + i + 1;
      indices.push(a0, a1, b0);
      indices.push(a1, b1, b0);
    }
  };

  // Ön üz (-Z normal), üst kənar (+Y), arxa üz (+Z), alt kənar (-Y)
  connectStrip(frontTop, frontBot);
  connectStrip(backTop, frontTop);
  connectStrip(backBot, backTop);
  connectStrip(frontBot, backBot);

  // Sol və sağ yan qapaqlar
  const addCap = (i: number, flip: boolean) => {
    const fb = frontBot + i;
    const ft = frontTop + i;
    const bt = backTop + i;
    const bb = backBot + i;
    if (flip) {
      indices.push(fb, bt, ft, fb, bb, bt);
    } else {
      indices.push(fb, ft, bt, fb, bt, bb);
    }
  };
  addCap(0, false);
  addCap(cols, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Konturlu stadion oturacaq yastığı (~24 üçbucaq, ön yumru waterfall kənar).
 */
function createContouredPan(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, 0.42);
  shape.lineTo(-0.2, 0.465);
  shape.lineTo(-0.11, 0.472);
  shape.lineTo(0.16, 0.445);
  shape.lineTo(0.2, 0.415);
  shape.lineTo(0.18, 0.375);
  shape.lineTo(-0.19, 0.382);
  shape.closePath();

  const pan = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: false,
    curveSegments: 1,
  });
  pan.rotateY(-Math.PI / 2);
  pan.translate(0.22, 0, 0);
  return pan;
}

/* ------------------------------------------------------------------ */
/*  1. Yüksək performanslı erqonomik stadion oturacağı (~112 üçbucaq)  */
/* ------------------------------------------------------------------ */

export const SEAT_SHELL_GEOMETRY = mergeIndexed([createContouredPan(), createCurvedBackrest()]);

function createSeatFrameGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Mərkəzi dayaq sütunu (betona bərkidilmiş)
  const column = new THREE.BoxGeometry(0.1, 0.38, 0.12);
  column.rotateX(-0.12);
  column.translate(0, 0.19, 0.07);
  parts.push(column);

  // Şarnir eninə tir
  const crossBar = new THREE.BoxGeometry(0.56, 0.045, 0.055);
  crossBar.translate(0, 0.365, 0.04);
  parts.push(crossBar);

  // Sol və sağ qolaltı dayaqları + qolaltı yastıqları
  for (const side of [-1, 1]) {
    const x = side * 0.275;
    const post = new THREE.BoxGeometry(0.036, 0.26, 0.052);
    post.translate(x, 0.48, 0.09);
    parts.push(post);

    const arm = new THREE.BoxGeometry(0.056, 0.034, 0.33);
    arm.rotateX(0.04);
    arm.translate(x, 0.625, 0.01);
    parts.push(arm);
  }

  return mergeIndexed(parts);
}

export const SEAT_FRAME_GEOMETRY = createSeatFrameGeometry();

/* ------------------------------------------------------------------ */
/*  2. 360° Dairəvi / Oval Stadion Profili (Swept Superellipse)        */
/* ------------------------------------------------------------------ */

export interface ProfilePoint {
  d: number;
  y: number;
  v?: number;
}

export function buildSweptRingGeometry(
  bowl: BowlSpec,
  profile: ProfilePoint[],
  radialSegments = 84,
  uvRepeatU = 24,
): THREE.BufferGeometry {
  const segCount = profile.length - 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let vAccum = 0;
  for (let p = 0; p < segCount; p++) {
    const a = profile[p];
    const b = profile[p + 1];
    const segLen = Math.hypot(b.d - a.d, b.y - a.y);
    const v0 = a.v ?? vAccum;
    const v1 = b.v ?? vAccum + segLen * 0.25;
    vAccum += segLen * 0.25;

    const baseVertex = positions.length / 3;

    for (let s = 0; s <= radialSegments; s++) {
      const uFrac = s / radialSegments;
      const theta = uFrac * Math.PI * 2;
      const [ax, az] = bowlPoint(bowl, theta, a.d);
      const [bx, bz] = bowlPoint(bowl, theta, b.d);

      positions.push(ax, a.y, az);
      uvs.push(uFrac * uvRepeatU, v0);

      positions.push(bx, b.y, bz);
      uvs.push(uFrac * uvRepeatU, v1);
    }

    for (let s = 0; s < radialSegments; s++) {
      const i0 = baseVertex + s * 2;
      const i1 = i0 + 1;
      const i2 = i0 + 2;
      const i3 = i0 + 3;
      indices.push(i0, i2, i1);
      indices.push(i2, i3, i1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Bir sektorun dairəvi maili örtük həndəsəsi (Orbit rejimində hover və klik zonası).
 */
export function buildSectorWedgeGeometry(
  bowl: BowlSpec,
  sector: Sector,
  arcSegments = 10,
): { surface: THREE.BufferGeometry; outline: THREE.BufferGeometry } {
  const positions: number[] = [];
  const indices: number[] = [];
  const marginTheta = 0.008;
  const t0 = sector.thetaStart + marginTheta;
  const t1 = sector.thetaEnd - marginTheta;
  const yLift = 0.92;

  for (let i = 0; i <= arcSegments; i++) {
    const f = i / arcSegments;
    const th = t0 + (t1 - t0) * f;
    const [x0, z0] = bowlPoint(bowl, th, sector.dStart - 0.15);
    const [x1, z1] = bowlPoint(bowl, th, sector.dEnd + 0.15);
    positions.push(x0, sector.yStart + yLift, z0);
    positions.push(x1, sector.yEnd + yLift + 0.3, z1);
  }

  for (let i = 0; i < arcSegments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(c, d, b);
  }

  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  surface.computeBoundingSphere();

  const loopPts: number[] = [];
  const pushPt = (th: number, d: number, y: number) => {
    const [x, z] = bowlPoint(bowl, th, d);
    loopPts.push(x, y, z);
  };
  for (let i = 0; i <= arcSegments; i++) {
    pushPt(t0 + ((t1 - t0) * i) / arcSegments, sector.dStart - 0.15, sector.yStart + yLift + 0.08);
  }
  for (let i = arcSegments; i >= 0; i--) {
    pushPt(t0 + ((t1 - t0) * i) / arcSegments, sector.dEnd + 0.15, sector.yEnd + yLift + 0.38);
  }
  pushPt(t0, sector.dStart - 0.15, sector.yStart + yLift + 0.08);

  const outline = new THREE.BufferGeometry();
  outline.setAttribute('position', new THREE.Float32BufferAttribute(loopPts, 3));

  return { surface, outline };
}
