import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { LEVELS } from '../levels';

/**
 * Symbol je Stufe: von der sanften Welle (Stufe 0) bis zur zackigen Linie (Stufe 5).
 */
const SHAPES: { amp: number; waves: number; jagged: boolean; irregular?: boolean }[] = [
  { amp: 1.6, waves: 1, jagged: false },
  { amp: 3.2, waves: 1.5, jagged: false },
  { amp: 4.5, waves: 2, jagged: false },
  { amp: 4, waves: 3, jagged: true },
  { amp: 6.5, waves: 3.5, jagged: true },
  { amp: 8.5, waves: 4.5, jagged: true, irregular: true },
];

function shapePath(level: number): string {
  const s = SHAPES[Math.max(0, Math.min(SHAPES.length - 1, level))];
  const x0 = 3;
  const x1 = 21;
  const mid = 12;
  if (!s.jagged) {
    // Glatte Sinuswelle
    const steps = 32;
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = mid - Math.sin(t * Math.PI * 2 * s.waves) * s.amp;
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
    }
    return d;
  }
  // Zackige Linie
  const pts = Math.round(s.waves * 2);
  const irregular = [1, 0.55, 1, 0.75, 1, 0.5, 0.9, 1, 0.7];
  let d = `M${x0} ${mid} `;
  for (let i = 1; i <= pts; i++) {
    const x = x0 + ((x1 - x0) * i) / (pts + 1);
    const f = s.irregular ? irregular[i % irregular.length] : 1;
    const y = mid + (i % 2 === 0 ? 1 : -1) * s.amp * f;
    d += `L${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  d += `L${x1} ${mid}`;
  return d;
}

type Props = {
  level: number;
  size?: number;
  /** Mit farbigem Kreis hinterlegt */
  badge?: boolean;
  color?: string;
};

export function LevelIcon({ level, size = 28, badge = false, color }: Props) {
  const lvl = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level))];
  const stroke = badge ? '#FFFFFF' : (color ?? lvl.color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {badge && <Circle cx={12} cy={12} r={12} fill={color ?? lvl.color} />}
      <Path
        d={shapePath(level)}
        stroke={stroke}
        strokeWidth={badge ? 2 : 2.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform={badge ? 'translate(12 12) scale(0.78) translate(-12 -12)' : undefined}
      />
    </Svg>
  );
}
