import { JOLT_THRESHOLD, LEVELS, Level, Scale, levelFor } from './levels';

/** Zeitauflösung der Aufzeichnung: 4 Messpunkte pro Sekunde */
export const BUCKET_MS = 250;
export const BUCKETS_PER_SEC = 1000 / BUCKET_MS;
/** Sichtbares Fenster im Diagramm: 2 Minuten */
export const WINDOW_SEC = 120;
export const WINDOW_BUCKETS = WINDOW_SEC * BUCKETS_PER_SEC;

/**
 * Ein Messpunkt (250 ms).
 * lo/hi: kleinster/größter Ausschlag der vertikalen Beschleunigung (m/s², mit Vorzeichen) → Seismograph-Linie
 * rms:   gleitender 2-Sekunden-RMS der Gesamterschütterung (m/s²) → Stufe
 * peak:  größte Einzelspitze (m/s²) → kräftige Stöße
 */
export type Bucket = { lo: number; hi: number; rms: number; peak: number };

export type Summary = {
  durationSec: number;
  avgRms: number;
  /** Typische Stufe (Median) */
  dominant: Level;
  strongest: Level;
  strongestRms: number;
  calmest: Level;
  /** Anteil der Zeit je Stufe (0..1), Index = Stufe */
  shares: number[];
  jolts: number;
};

export function summarize(buckets: Bucket[], scale: Scale = 'kinderwagen'): Summary {
  const shares = LEVELS.map(() => 0);
  let sumSq = 0;
  let maxRms = 0;
  let minRms = Infinity;
  let jolts = 0;
  let inJolt = false;
  for (const b of buckets) {
    shares[levelFor(b.rms, scale).index] += 1;
    sumSq += b.rms * b.rms;
    if (b.rms > maxRms) maxRms = b.rms;
    if (b.rms < minRms) minRms = b.rms;
    const isJolt = b.peak >= JOLT_THRESHOLD;
    if (isJolt && !inJolt) jolts++;
    inJolt = isJolt;
  }
  const n = Math.max(buckets.length, 1);
  for (let i = 0; i < shares.length; i++) shares[i] /= n;
  // Typische Stufe = Median: Auf dieser Stufe oder ruhiger lag das Kind mindestens die Hälfte der Zeit
  let dominantIdx = 0;
  let cum = 0;
  for (let i = 0; i < shares.length; i++) {
    cum += shares[i];
    if (cum >= 0.5) {
      dominantIdx = i;
      break;
    }
  }
  return {
    durationSec: buckets.length / BUCKETS_PER_SEC,
    avgRms: Math.sqrt(sumSq / n),
    dominant: LEVELS[dominantIdx],
    strongest: levelFor(maxRms, scale),
    strongestRms: maxRms,
    calmest: levelFor(minRms === Infinity ? 0 : minRms, scale),
    shares,
    jolts,
  };
}

export function formatDuration(sec: number): string {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return (h > 0 ? `${h}:` : '') + `${mm}:${String(r).padStart(2, '0')}`;
}

export function formatNumber(n: number, digits = 2): string {
  return n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
