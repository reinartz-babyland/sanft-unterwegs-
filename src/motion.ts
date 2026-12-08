// Bewegungssensor – iOS/Android (nativ über expo-sensors). Die Browser-Variante steht in motion.web.ts.
import { DeviceMotion } from 'expo-sensors';

export type Vec = { x: number; y: number; z: number };
/** acc: Beschleunigung ohne Schwerkraft (falls verfügbar), accG: inkl. Schwerkraft – beides in m/s² */
export type MotionSample = { acc: Vec | null; accG: Vec | null };

const SAMPLE_INTERVAL_MS = 20; // 50 Hz

/** Fragt die Freigabe an und prüft, ob der Sensor verfügbar ist. Gibt eine Fehlermeldung zurück oder null. */
export async function requestMotionAccess(): Promise<string | null> {
  try {
    const perm = await DeviceMotion.requestPermissionsAsync();
    if (perm.status !== 'granted') {
      return 'Bitte erlaube den Zugriff auf „Bewegung & Fitness“ in den Einstellungen, damit gemessen werden kann.';
    }
  } catch {
    // Plattform ohne Freigabe-Dialog – einfach weiter
  }
  const available = await DeviceMotion.isAvailableAsync().catch(() => false);
  return available ? null : 'Der Bewegungssensor ist auf diesem Gerät nicht verfügbar.';
}

export function subscribeMotion(onSample: (s: MotionSample) => void): () => void {
  DeviceMotion.setUpdateInterval(SAMPLE_INTERVAL_MS);
  const sub = DeviceMotion.addListener((m) => onSample({ acc: m.acceleration, accG: m.accelerationIncludingGravity }));
  return () => sub.remove();
}
