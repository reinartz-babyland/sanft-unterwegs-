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
  /** Obergrenze des RMS-Werts in m/s² (exklusiv) */
  max: number;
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
    max: 0.35,
    emoji: '🤱',
    title: 'Wie in deinen Armen',
    live: 'So weich, als würdest du dein Kind in den Armen tragen.',
    summary: 'so weich, als würdest du es in den Armen tragen',
    color: levelColors[0],
  },
  {
    index: 1,
    max: 0.7,
    emoji: '🛏️',
    title: 'Sanftes Wiegen',
    live: 'Wie sanftes Schaukeln in der Wiege.',
    summary: 'so ruhig wie beim sanften Wiegen in der Wiege',
    color: levelColors[1],
  },
  {
    index: 2,
    max: 1.3,
    emoji: '🛣️',
    title: 'Glatter Asphalt',
    live: 'Wie ein Kinderwagen auf glattem Asphalt.',
    summary: 'wie im Kinderwagen auf glattem Asphalt',
    color: levelColors[2],
  },
  {
    index: 3,
    max: 2.3,
    emoji: '🧱',
    title: 'Kopfsteinpflaster',
    live: 'Wie über Kopfsteinpflaster geschoben.',
    summary: 'als würde es über Kopfsteinpflaster geschoben',
    color: levelColors[3],
  },
  {
    index: 4,
    max: 3.6,
    emoji: '🚲',
    title: 'Fahrrad auf dem Feldweg',
    live: 'Wie Fahrradfahren auf einem Feldweg.',
    summary: 'wie beim Fahrradfahren auf einem Feldweg',
    color: levelColors[4],
  },
  {
    index: 5,
    max: Infinity,
    emoji: '🚙',
    title: 'Waschbrettpiste',
    live: 'Wie mit dem Auto über eine Waschbrettpiste.',
    summary: 'wie mit dem Auto auf einer Waschbrettpiste',
    color: levelColors[5],
  },
];

export function levelFor(rms: number): Level {
  for (const l of LEVELS) if (rms < l.max) return l;
  return LEVELS[LEVELS.length - 1];
}

/** Grenze für einen "kräftigen Stoß" (Einzelspitze) in m/s² ≈ 0,6 g */
export const JOLT_THRESHOLD = 6;

/** Untergrenze der Anzeige: Stufe als Bereichstext, z. B. "0,35 – 0,7 m/s²" */
export function levelRange(l: Level): string {
  const min = l.index === 0 ? 0 : LEVELS[l.index - 1].max;
  const f = (n: number) => n.toLocaleString('de-DE');
  return l.max === Infinity ? `ab ${f(min)} m/s²` : `${f(min)} – ${f(l.max)} m/s²`;
}
