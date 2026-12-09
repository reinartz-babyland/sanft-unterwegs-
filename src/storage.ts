import AsyncStorage from '@react-native-async-storage/async-storage';
import { summarize, type Bucket } from './analysis';
import { SCALES_VERSION, scaleFor, type Placement } from './levels';

export type { Placement };

/** Alle Daten bleiben lokal auf dem Gerät – kein Konto, keine Cloud. */


export const PLACEMENTS: { id: Placement; label: string; emoji: string }[] = [
  { id: 'kinderwagen', label: 'Kinderwagen', emoji: '👶' },
  { id: 'autositz', label: 'Autositz', emoji: '🚗' },
  { id: 'babyschale', label: 'Babyschale', emoji: '🧺' },
  { id: 'trage', label: 'Trage', emoji: '🤱' },
  { id: 'sonstiges', label: 'Sonstiges', emoji: '📍' },
];

export type MeasurementMeta = {
  id: string;
  name: string;
  placement: Placement;
  createdAt: number;
  durationSec: number;
  avgRms: number;
  dominant: number;
  strongest: number;
  jolts: number;
  shares: number[];
  /** Mit welchen Grenzwerten wurde eingestuft? */
  scalesVersion?: string;
};

export type Measurement = MeasurementMeta & { buckets: Bucket[] };

const INDEX_KEY = 'messungen:index';
const dataKey = (id: string) => `messungen:daten:${id}`;

export async function listMeasurements(): Promise<MeasurementMeta[]> {
  const raw = await AsyncStorage.getItem(INDEX_KEY);
  let list: MeasurementMeta[] = raw ? JSON.parse(raw) : [];
  // Wurden die Grenzwerte seitdem angepasst? Dann alte Messungen neu einstufen.
  if (list.some((m) => m.scalesVersion !== SCALES_VERSION)) {
    list = await Promise.all(list.map((m) => (m.scalesVersion === SCALES_VERSION ? m : reclassify(m))));
    await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(list));
  }
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

async function reclassify(meta: MeasurementMeta): Promise<MeasurementMeta> {
  const { buckets } = await loadMeasurement(meta);
  if (buckets.length === 0) return { ...meta, scalesVersion: SCALES_VERSION };
  const s = summarize(buckets, scaleFor(meta.placement));
  return {
    ...meta,
    avgRms: s.avgRms,
    dominant: s.dominant.index,
    strongest: s.strongest.index,
    jolts: s.jolts,
    shares: s.shares,
    scalesVersion: SCALES_VERSION,
  };
}

export async function saveMeasurement(m: Measurement): Promise<void> {
  const { buckets, ...rest } = m;
  const meta: MeasurementMeta = { ...rest, scalesVersion: SCALES_VERSION };
  // Kompakt speichern: [lo, hi, rms, peak]
  const packed = buckets.map((b) => [b.lo, b.hi, b.rms, b.peak]);
  await AsyncStorage.setItem(dataKey(m.id), JSON.stringify(packed));
  const list = await listMeasurements();
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify([meta, ...list.filter((x) => x.id !== m.id)]));
}

export async function loadMeasurement(meta: MeasurementMeta): Promise<Measurement> {
  const raw = await AsyncStorage.getItem(dataKey(meta.id));
  const packed: number[][] = raw ? JSON.parse(raw) : [];
  return { ...meta, buckets: packed.map(([lo, hi, rms, peak]) => ({ lo, hi, rms, peak })) };
}

export async function renameMeasurement(id: string, name: string): Promise<void> {
  const list = await listMeasurements();
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(list.map((x) => (x.id === id ? { ...x, name } : x))));
}

export async function deleteMeasurement(id: string): Promise<void> {
  await AsyncStorage.removeItem(dataKey(id));
  const list = await listMeasurements();
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(list.filter((x) => x.id !== id)));
}

export function defaultName(date: Date, placement: Placement): string {
  const label = PLACEMENTS.find((p) => p.id === placement)?.label ?? 'Messung';
  const d = date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
  const t = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `${label} · ${d}, ${t} Uhr`;
}
