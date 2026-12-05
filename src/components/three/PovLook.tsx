import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { clamp } from '../../utils/format';

const MAX_YAW = THREE.MathUtils.degToRad(70);
const MIN_PITCH = THREE.MathUtils.degToRad(-28);
const MAX_PITCH = THREE.MathUtils.degToRad(22);
const FOV_MIN = 22;
const FOV_MAX = 75;

interface Props {
  eye: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * "Oturacaqdan Baxış" (POV) idarəsi:
 * kamera oturacağın göz səviyyəsində sabit qalır, istifadəçi
 * məhdud bucaq daxilində başını sağa-sola / yuxarı-aşağı çevirir.
 * Siçan sürüşdürmə + diyircək (zoom) və touch sürüşdürmə + pinch dəstəklənir.
 */
export function PovLook({ eye, target }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const st = useRef({ yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, fov: camera.fov, tFov: camera.fov });

  // Baza istiqaməti: göz → meydançanın mərkəzi
  const base = useRef({ yaw: 0, pitch: 0 });
  useEffect(() => {
    const d = target.clone().sub(eye).normalize();
    base.current = { yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y) };
  }, [eye, target]);

  useEffect(() => {
    const el = gl.domElement;
    const s = st.current;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinchDist = 0;
    const pinch = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };

    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) pinchDist = pinch();
      el.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      if (pointers.size === 1) {
        const k = 0.0032 * (s.fov / 60);
        s.tYaw = clamp(s.tYaw + (e.clientX - prev.x) * k, -MAX_YAW, MAX_YAW);
        s.tPitch = clamp(s.tPitch + (e.clientY - prev.y) * k, MIN_PITCH, MAX_PITCH);
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const d = pinch();
        s.tFov = clamp(s.tFov - (d - pinchDist) * 0.08, FOV_MIN, FOV_MAX);
        pinchDist = d;
      }
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (!pointers.size) el.style.cursor = 'grab';
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      s.tFov = clamp(s.tFov + e.deltaY * 0.03, FOV_MIN, FOV_MAX);
    };

    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.style.cursor = '';
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  const look = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const s = st.current;
    const k = 1 - Math.exp(-dt * 8);
    s.yaw += (s.tYaw - s.yaw) * k;
    s.pitch += (s.tPitch - s.pitch) * k;
    s.fov += (s.tFov - s.fov) * k;

    if (Math.abs(camera.fov - s.fov) > 0.01) {
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
    }

    const yaw = base.current.yaw + s.yaw;
    const pitch = clamp(base.current.pitch + s.pitch, -1.3, 1.3);
    camera.position.copy(eye);
    look.current.set(
      eye.x + Math.sin(yaw) * Math.cos(pitch),
      eye.y + Math.sin(pitch),
      eye.z + Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(look.current);
  });

  return null;
}
