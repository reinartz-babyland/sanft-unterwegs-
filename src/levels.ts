import { levelColors } from './theme';

/**
 * Erschütterungsstufen.
 *
 * Maßgeblich ist der RMS-Wert (quadratisches Mittel) der Beschleunigung ohne Erdanziehung
 * über ein gleitendes Fenster von 2 Sekunden, in m/s².
 * Die Grenzwerte sind praxisnahe Schätzwerte und können nach Testfahrten hier feinjustiert werden.
 */
export type Level = {
  index: number;
  emoji: string;
  title: string;
  /** Satz für die Live-Anzeige: "Fühlt sich gerade an …" */
  live: string;
  /** Satz für die Auswertung: "Dein Kind lag überwiegend …" */
  summary: string;
  color: string;
};

export const LEVELS: Level[] = [
  {
    index: 0,
    emoji: '🤱',
    title: 'Wie in deinen Armen',
    live: 'So weich, als würdest du dein Kind in den Armen tragen.',
    summary: 'so weich, als würdest du es in den Armen tragen',
    color: levelColors[0],
  },
  {
    index: 1,
    emoji: '🛏️',
    title: 'Sanftes Wiegen',
    live: 'Wie sanftes Schaukeln in der Wiege.',
    summary: 'so ruhig wie beim sanften Wiegen in der Wiege',
    color: levelColors[1],
  },
  {
    index: 2,
    emoji: '🛣️',
    title: 'Glatter Asphalt',
    live: 'Wie ein Kinderwagen auf glattem Asphalt.',
    summary: 'wie im Kinderwagen auf glattem Asphalt',
    color: levelColors[2],
  },
  {
    index: 3,
    emoji: '🧱',
    title: 'Kopfsteinpflaster',
    live: 'Wie über Kopfsteinpflaster geschoben.',
    summary: 'als würde es über Kopfsteinpflaster geschoben',
    color: levelColors[3],
  },
  {
    index: 4,
    emoji: '🚲',
    title: 'Fahrrad auf dem Feldweg',
    live: 'Wie Fahrradfahren auf einem Feldweg.',
    summary: 'wie beim Fahrradfahren auf einem Feldweg',
    color: levelColors[4],
  },
  {
    index: 5,
    emoji: '🚙',
    title: 'Waschbrettpiste',
    live: 'Wie mit dem Auto über eine Waschbrettpiste.',
    summary: 'wie mit dem Auto auf einer Waschbrettpiste',
    color: levelColors[5],
  },
];

// ── Skalen je Situation ──────────────────────────────────────────────
// Ein Auto federt viel stärker als ein Kinderwagen mit kleinen Rädern. Deshalb hat jede Situation
// ihre eigenen Grenzwerte. Je Skala: Obergrenzen der Stufen 0–4 in m/s² (darüber = Stufe 5).
// → Nach Testfahrten werden NUR diese Zahlen angepasst.

export type Scale = 'kinderwagen' | 'auto';

export const SCALES: Record<Scale, { label: string; limits: number[] }> = {
  kinderwagen: { label: 'Kinderwagen & Trage', limits: [0.35, 0.7, 1.3, 2.3, 3.6] },
  auto: { label: 'Autositz & Babyschale', limits: [0.35, 0.7, 1.3, 2.3, 3.6] },
};

/** Versionsstempel der Grenzwerte – ändert sich bei jeder Anpassung, damit gespeicherte Messungen neu eingestuft werden */
export const SCALES_VERSION = JSON.stringify(SCALES);

export type Placement = 'kinderwagen' | 'autositz' | 'babyschale' | 'trage' | 'sonstiges';

/** Welche Skala gilt für welchen Ort? */
export function scaleFor(placement: Placement): Scale {
  return placement === 'autositz' || placement === 'babyschale' ? 'auto' : 'kinderwagen';
}

export function levelFor(rms: number, scale: Scale = 'kinderwagen'): Level {
  const limits = SCALES[scale].limits;
  for (let i = 0; i < limits.length; i++) if (rms < limits[i]) return LEVELS[i];
  return LEVELS[LEVELS.length - 1];
}

/** Grenze für einen "kräftigen Stoß" (Einzelspitze) in m/s² ≈ 0,6 g */
export const JOLT_THRESHOLD = 6;

/** Bereichstext einer Stufe, z. B. "0,35 – 0,7 m/s²" */
export function levelRange(l: Level, scale: Scale = 'kinderwagen'): string {
  const limits = SCALES[scale].limits;
  const f = (n: number) => n.toLocaleString('de-DE');
  const min = l.index === 0 ? 0 : limits[l.index - 1];
  return l.index >= limits.length ? `ab ${f(min)} m/s²` : `${f(min)} – ${f(limits[l.index])} m/s²`;
}
