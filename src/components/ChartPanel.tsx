import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { BUCKETS_PER_SEC, WINDOW_BUCKETS, WINDOW_SEC, formatDuration, type Bucket } from '../analysis';
import type { Scale } from '../levels';
import { colors, spacing } from '../theme';
import { SeismoChart } from './SeismoChart';

type Props = { buckets: Bucket[]; version?: number; live?: boolean; scale?: Scale };

/**
 * Seismograph mit Schieber: Sichtbar sind immer 2 Minuten.
 * Bei längeren Messungen lässt sich mit dem Schieber die Zeit davor ins Bild holen.
 */
export function ChartPanel({ buckets, version, live = false, scale }: Props) {
  const total = buckets.length;
  // null = immer dem neuesten Messpunkt folgen
  const [pinnedEnd, setPinnedEnd] = useState<number | null>(null);
  const end = pinnedEnd == null ? total : Math.min(pinnedEnd, total);
  const canScroll = total > WINDOW_BUCKETS;
  const start = Math.max(0, end - WINDOW_BUCKETS);

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.caption}>
          {canScroll
            ? `Ausschnitt ${formatDuration(start / BUCKETS_PER_SEC)} – ${formatDuration(end / BUCKETS_PER_SEC)}`
            : `Sichtbar: ${WINDOW_SEC / 60} Minuten`}
        </Text>
        {live && pinnedEnd != null && (
          <Pressable onPress={() => setPinnedEnd(null)} hitSlop={8}>
            <Text style={styles.liveLink}>Zu live springen ▶</Text>
          </Pressable>
        )}
      </View>
      <SeismoChart buckets={buckets} end={end} version={version} live={live && pinnedEnd == null} scale={scale} />
      {canScroll ? (
        <View style={styles.sliderRow}>
          <Text style={styles.sliderLabel}>◀ früher</Text>
          <Slider
            style={styles.slider}
            minimumValue={WINDOW_BUCKETS}
            maximumValue={total}
            step={BUCKETS_PER_SEC}
            value={end}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
            onValueChange={(v) => setPinnedEnd(v >= total - BUCKETS_PER_SEC ? null : Math.round(v))}
            accessibilityLabel="Zeitfenster verschieben"
          />
          <Text style={styles.sliderLabel}>{live ? 'live ▶' : 'Ende ▶'}</Text>
        </View>
      ) : (
        <Text style={styles.hint}>
          {live
            ? 'Ab 2 Minuten Messdauer kannst du mit einem Schieber zurückspulen.'
            : 'Die gesamte Messung passt in das 2-Minuten-Fenster.'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.s },
  caption: { fontSize: 13, color: colors.textMuted },
  liveLink: { fontSize: 13, color: colors.accent, fontWeight: '700' },
  sliderRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.s },
  slider: { flex: 1, height: 36, marginHorizontal: spacing.s },
  sliderLabel: { fontSize: 12, color: colors.textMuted },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: spacing.s },
});
