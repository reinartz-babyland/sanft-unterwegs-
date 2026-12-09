import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { BUCKETS_PER_SEC, WINDOW_BUCKETS, formatDuration, type Bucket } from '../analysis';
import { LEVELS, levelFor, type Scale } from '../levels';
import { colors } from '../theme';
import { LevelIcon } from './LevelIcon';

const Y_MAX = 8; // m/s² – Vollausschlag
const PAD_TOP = 30;
const PAD_BOTTOM = 30;
const AXIS_H = 18;

type Props = {
  buckets: Bucket[];
  /** Ende des sichtbaren Fensters (exklusiv, Index in buckets) */
  end: number;
  /** Änderungszähler, damit live neu gezeichnet wird */
  version?: number;
  live?: boolean;
  height?: number;
  scale?: Scale;
};

/** Seismograph der Erschütterungen – zeigt immer ein 2-Minuten-Fenster. */
export function SeismoChart({ buckets, end, version, live = false, height = 210, scale = 'kinderwagen' }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const plotH = height - AXIS_H;
  const mid = PAD_TOP + (plotH - PAD_TOP - PAD_BOTTOM) / 2;
  const amp = (plotH - PAD_TOP - PAD_BOTTOM) / 2;

  const model = useMemo(() => {
    if (width <= 0) return null;
    const stop = Math.min(end, buckets.length);
    const start = Math.max(0, stop - WINDOW_BUCKETS);
    const step = width / WINDOW_BUCKETS;
    const y = (v: number) => {
      const s = Math.sqrt(Math.min(Math.abs(v), Y_MAX) / Y_MAX);
      return mid - Math.sign(v) * s * amp;
    };
    // Ein Pfad pro Stufe → wenige SVG-Elemente, flüssiges Live-Zeichnen
    const paths = LEVELS.map(() => '');
    let maxI = -1;
    let minI = -1;
    for (let i = start; i < stop; i++) {
      const b = buckets[i];
      const x = ((i - start) * step + step / 2).toFixed(1);
      let y1 = y(b.hi);
      let y2 = y(b.lo);
      if (y2 - y1 < 1) {
        y1 -= 0.5;
        y2 += 0.5;
      }
      paths[levelFor(b.rms, scale).index] += `M${x} ${y1.toFixed(1)}V${y2.toFixed(1)}`;
      if (maxI < 0 || b.rms > buckets[maxI].rms) maxI = i;
      if (minI < 0 || b.rms < buckets[minI].rms) minI = i;
    }
    const ticks: { x: number; label: string }[] = [];
    const tickEvery = 30 * BUCKETS_PER_SEC;
    for (let k = 0; k <= WINDOW_BUCKETS; k += tickEvery) {
      const idx = start + k;
      const isNow = live && idx === stop && stop >= WINDOW_BUCKETS;
      ticks.push({ x: k * step, label: isNow ? 'jetzt' : formatDuration(idx / BUCKETS_PER_SEC) });
    }
    const markerX = (i: number) => (i - start) * step + step / 2;
    const showMarkers = stop - start >= 8 && maxI >= 0 && buckets[maxI].rms - buckets[minI].rms > 0.05;
    return {
      paths,
      ticks,
      step,
      max: showMarkers ? { x: markerX(maxI), level: levelFor(buckets[maxI].rms, scale).index } : null,
      min: showMarkers ? { x: markerX(minI), level: levelFor(buckets[minI].rms, scale).index } : null,
      cursorX: live ? (stop - start) * step : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, buckets, end, version, live, mid, amp, scale]);

  return (
    <View style={[styles.wrap, { height }]} onLayout={onLayout}>
      {model && (
        <>
          <Svg width={width} height={height}>
            <Rect x={0} y={0} width={width} height={plotH} fill={colors.chartBg} />
            {model.ticks.map((t, i) => (
              <Line key={i} x1={t.x} x2={t.x} y1={PAD_TOP - 8} y2={plotH} stroke={colors.chartGrid} strokeWidth={1} />
            ))}
            <Line x1={0} x2={width} y1={mid} y2={mid} stroke={colors.chartGrid} strokeWidth={1} />
            {model.max && (
              <Line x1={model.max.x} x2={model.max.x} y1={PAD_TOP - 4} y2={mid} stroke={LEVELS[model.max.level].color} strokeWidth={1} strokeDasharray="3 3" />
            )}
            {model.min && (
              <Line x1={model.min.x} x2={model.min.x} y1={mid} y2={plotH - PAD_BOTTOM + 4} stroke={LEVELS[model.min.level].color} strokeWidth={1} strokeDasharray="3 3" />
            )}
            {model.paths.map((d, i) =>
              d ? (
                <Path key={i} d={d} stroke={LEVELS[i].color} strokeWidth={Math.max(1, model.step * 0.9)} strokeLinecap="butt" />
              ) : null,
            )}
            {model.cursorX != null && (
              <Line x1={model.cursorX} x2={model.cursorX} y1={PAD_TOP - 8} y2={plotH} stroke={colors.accent} strokeWidth={1.5} />
            )}
          </Svg>
          {model.max && <Marker x={model.max.x} top={2} level={model.max.level} label="stärkste" width={width} />}
          {model.min && <Marker x={model.min.x} top={plotH - 26} level={model.min.level} label="ruhigste" width={width} />}
          {model.ticks.map((t, i) => (
            <Text
              key={i}
              style={[
                styles.tick,
                { top: plotH + 2, left: Math.min(Math.max(t.x - 20, 0), width - 40) },
                i === 0 && { textAlign: 'left' },
                i === model.ticks.length - 1 && { textAlign: 'right' },
              ]}
            >
              {t.label}
            </Text>
          ))}
        </>
      )}
    </View>
  );
}

function Marker({ x, top, level, label, width }: { x: number; top: number; level: number; label: string; width: number }) {
  const size = 24;
  const flip = x > width - 90;
  // Am Rand nicht abschneiden
  x = Math.min(Math.max(x, size / 2), width - size / 2);
  return (
    <View
      style={[
        styles.marker,
        { top, flexDirection: flip ? 'row-reverse' : 'row' },
        flip ? { right: width - x - size / 2 } : { left: x - size / 2 },
      ]}
      pointerEvents="none"
    >
      <LevelIcon level={level} size={size} badge />
      <Text style={[styles.markerLabel, { color: LEVELS[level].color }, flip && { marginRight: 4, marginLeft: 0, textAlign: 'right' }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', overflow: 'hidden', borderRadius: 12 },
  tick: { position: 'absolute', width: 40, fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  marker: { position: 'absolute', alignItems: 'center' },
  markerLabel: { fontSize: 11, fontWeight: '700', marginLeft: 4 },
});
