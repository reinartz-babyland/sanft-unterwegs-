import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatDuration, formatNumber, summarize, type Bucket } from '../analysis';
import { LEVELS, type Scale } from '../levels';
import { colors, radius, spacing } from '../theme';
import { ChartPanel } from './ChartPanel';
import { Distribution } from './Distribution';
import { LevelIcon } from './LevelIcon';
import { Card, SectionTitle } from './ui';

export function verdictText(dominant: number): string {
  return `Dein Kind lag überwiegend ${LEVELS[dominant].summary}.`;
}

/** Zusatzsatz, wenn es zwischendurch deutlich kräftiger wurde */
export function peakText(dominant: number, strongest: number): string | null {
  if (strongest < dominant + 2) return null;
  const l = LEVELS[strongest];
  return `Zwischendurch wurde es deutlich kräftiger – bis hin zu: ${l.emoji} ${l.title}.`;
}

export function joltText(n: number): string {
  if (n === 0) return 'Keine kräftigen Einzelstöße';
  return n === 1 ? '1 kräftiger Einzelstoß' : `${n} kräftige Einzelstöße`;
}

/** Auswertung einer Messung: Urteil, Kennzahlen, Verteilung und Seismograph. */
export function ResultView({ buckets, scale }: { buckets: Bucket[]; scale?: Scale }) {
  const s = useMemo(() => summarize(buckets, scale), [buckets, scale]);
  return (
    <View style={{ gap: spacing.m }}>
      <Card style={[styles.verdict, { borderColor: s.dominant.color }]}>
        <View style={styles.verdictHead}>
          <LevelIcon level={s.dominant.index} size={52} badge />
          <Text style={styles.verdictEmoji}>{s.dominant.emoji}</Text>
        </View>
        <Text style={styles.verdictText}>{verdictText(s.dominant.index)}</Text>
        {peakText(s.dominant.index, s.strongest.index) && (
          <Text style={styles.peakText}>{peakText(s.dominant.index, s.strongest.index)}</Text>
        )}
      </Card>

      <View style={styles.stats}>
        <Stat label="Dauer" value={formatDuration(s.durationSec)} />
        <Stat label="Ø Erschütterung" value={`${formatNumber(s.avgRms)} m/s²`} />
        <Stat
          label="Stärkste Stelle"
          value={s.strongest.title}
          icon={<LevelIcon level={s.strongest.index} size={24} badge />}
        />
        <Stat
          label="Ruhigste Stelle"
          value={s.calmest.title}
          icon={<LevelIcon level={s.calmest.index} size={24} badge />}
        />
      </View>
      <Text style={styles.jolts}>⚡ {joltText(s.jolts)}</Text>

      <Card>
        <SectionTitle>Seismograph</SectionTitle>
        <ChartPanel buckets={buckets} scale={scale} />
      </Card>

      <Card>
        <SectionTitle>So verteilte sich die Fahrt</SectionTitle>
        <Distribution shares={s.shares} />
      </Card>
    </View>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statValueRow}>
        {icon && <View style={{ flexShrink: 0 }}>{icon}</View>}
        <Text style={styles.statValue} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  verdict: { borderWidth: 2, alignItems: 'center', paddingVertical: spacing.l, gap: spacing.m },
  verdictHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  verdictEmoji: { fontSize: 40 },
  verdictText: { fontSize: 21, lineHeight: 29, fontWeight: '700', color: colors.text, textAlign: 'center' },
  peakText: { fontSize: 16, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.m,
  },
  statLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 4 },
  statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statValue: { fontSize: 16, fontWeight: '700', color: colors.text, flexShrink: 1 },
  jolts: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
