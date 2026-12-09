import { levelColors } from './theme';

/**
 * Erschütterungsstufen für den Kinderwagen.
 *
 * Maßgeblich ist der RMS-Wert (quadratisches Mittel) der Beschleunigung ohne Erdanziehung
 * über ein gleitendes Fenster von 2 Sekunden, in m/s².
 */
export type Level = {
  index: number;
  emoji: string;
  title: string;
  /** Satz für die Live-Anzeige */
  live: string;
  /** Satz für die Auswertung: "Dein Kind lag überwiegend …" */
  summary: string;
  color: string;
};

export const LEVELS: Level[] = [
  {
    index: 0,
    emoji: '🛣️',
    title: 'Glatt wie auf Asphalt',
    live: 'Ganz ruhig – wie auf glattem Asphalt.',
    summary: 'so ruhig wie auf glattem Asphalt',
    color: levelColors[0],
  },
  {
    index: 1,
    emoji: '🚶',
    title: 'Gehweg mit leichten Unebenheiten',
    live: 'Wie auf einem Gehweg mit leichten Unebenheiten.',
    summary: 'wie auf einem Gehweg mit leichten Unebenheiten',
    color: levelColors[1],
  },
  {
    index: 2,
    emoji: '🌳',
    title: 'Parkähnliche Wege',
    live: 'Wie auf parkähnlichen Wegen.',
    summary: 'wie auf parkähnlichen Wegen',
    color: levelColors[2],
  },
  {
    index: 3,
    emoji: '🧱',
    title: 'Kopfsteinpflaster oder Feldweg',
    live: 'Wie auf Kopfsteinpflaster oder einem Feldweg.',
    summary: 'wie auf Kopfsteinpflaster oder einem Feldweg',
    color: levelColors[3],
  },
  {
    index: 4,
    emoji: '🌲',
    title: 'Waldboden mit Wurzeln',
    live: 'Wie auf Waldboden mit Wurzeln.',
    summary: 'wie auf Waldboden mit Wurzeln',
    color: levelColors[4],
  },
];

/**
 * Obergrenzen der Stufen 0–3 in m/s² (alles darüber = Stufe 4 „Waldboden mit Wurzeln“).
 * → Nach Testfahrten werden NUR diese Zahlen angepasst.
 *
 * Kalibrierung:
 * - Kinderwagen, holprige Strecke: Ø 2,97 → soll „Kopfsteinpflaster oder Feldweg“ sein ✓
 */
export const LIMITS = [0.5, 1.0, 2.0, 4.0];

/** Versionsstempel – ändert sich bei jeder Anpassung, damit gespeicherte Messungen neu eingestuft werden */
export const LEVELS_VERSION = JSON.stringify({ n: LEVELS.length, limits: LIMITS });

export function levelFor(rms: number): Level {
  for (let i = 0; i < LIMITS.length; i++) if (rms < LIMITS[i]) return LEVELS[i];
  return LEVELS[LEVELS.length - 1];
}

/** Grenze für einen "kräftigen Stoß" (Einzelspitze) in m/s² ≈ 0,6 g */
export const JOLT_THRESHOLD = 6;

/** Bereichstext einer Stufe, z. B. "0,5 – 1 m/s²" */
export function levelRange(l: Level): string {
  const f = (n: number) => n.toLocaleString('de-DE');
  const min = l.index === 0 ? 0 : LIMITS[l.index - 1];
  return l.index >= LIMITS.length ? `ab ${f(min)} m/s²` : `${f(min)} – ${f(LIMITS[l.index])} m/s²`;
}
