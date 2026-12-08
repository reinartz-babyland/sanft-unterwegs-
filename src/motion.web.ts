// Bewegungssensor – Browser-Variante (Safari auf iPhone, Chrome auf Android).
// Nutzt direkt das Web-Ereignis "devicemotion".
import type { MotionSample } from './motion';

export type { MotionSample, Vec } from './motion';

type PermissionFn = () => Promise<'granted' | 'denied' | 'default'>;

export async function requestMotionAccess(): Promise<string | null> {
  if (typeof window === 'undefined' || typeof DeviceMotionEvent === 'undefined') {
    return 'Dein Browser unterstützt keine Bewegungsdaten.';
  }
  // iPhone/iPad: Freigabe muss direkt nach dem Tipp angefragt werden
  const request = (DeviceMotionEvent as unknown as { requestPermission?: PermissionFn }).requestPermission;
  if (request) {
    try {
      const status = await request();
      if (status !== 'granted') {
        return 'Bitte erlaube den Zugriff auf „Bewegung und Ausrichtung“. Lade dazu die Seite neu und tippe auf „Erlauben“.';
      }
    } catch {
      return 'Der Zugriff auf die Bewegungsdaten wurde nicht erlaubt.';
    }
  }
  // Prüfen, ob tatsächlich Daten ankommen
  const ok = await new Promise<boolean>((resolve) => {
    const onEvent = (e: DeviceMotionEvent) => {
      if (e.accelerationIncludingGravity?.x != null || e.acceleration?.x != null) {
        cleanup();
        resolve(true);
      }
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve(false);
    }, 1500);
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('devicemotion', onEvent);
    };
    window.addEventListener('devicemotion', onEvent);
  });
  if (!ok) {
    return window.location.protocol === 'https:' || window.location.hostname === 'localhost'
      ? 'Es kommen keine Bewegungsdaten an. Bitte öffne die Seite auf deinem Handy.'
      : 'Bewegungsdaten gibt es nur über eine sichere Verbindung (https).';
  }
  return null;
}

export function subscribeMotion(onSample: (s: MotionSample) => void): () => void {
  const vec = (v: DeviceMotionEventAcceleration | null) =>
    v && v.x != null && v.y != null && v.z != null ? { x: v.x, y: v.y, z: v.z } : null;
  const handler = (e: DeviceMotionEvent) => onSample({ acc: vec(e.acceleration), accG: vec(e.accelerationIncludingGravity) });
  window.addEventListener('devicemotion', handler);
  return () => window.removeEventListener('devicemotion', handler);
}
