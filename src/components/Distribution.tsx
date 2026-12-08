import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LEVELS } from '../levels';
import { colors, spacing } from '../theme';
import { LevelIcon } from './LevelIcon';

/** Gestapelter Balken: Wie viel Zeit verbrachte das Kind auf welcher Stufe? */
export function DistributionBar({ shares, height = 14 }: { shares: number[]; height?: number }) {
  return (
    <View style={[styles.bar, { height, borderRadius: height / 2 }]}>
      {shares.map((s, i) =>
        s > 0 ? <View key={i} style={{ flex: s, backgroundColor: LEVELS[i].color }} /> : null,
      )}
    </View>
  );
}

/** Balken plus Legende mit Prozentangaben */
export function Distribution({ shares }: { shares: number[] }) {
  return (
    <View>
      <DistributionBar shares={shares} />
      <View style={styles.legend}>
        {LEVELS.map((l) => {
          const pct = Math.round(shares[l.index] * 100);
          if (shares[l.index] === 0) return null;
          return (
            <View key={l.index} style={styles.row}>
              <LevelIcon level={l.index} size={22} />
              <Text style={styles.rowText}>{l.title}</Text>
              <Text style={styles.pct}>{pct < 1 ? '< 1' : pct} %</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', overflow: 'hidden', backgroundColor: colors.surfaceAlt },
  legend: { marginTop: spacing.m, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  rowText: { flex: 1, fontSize: 15, color: colors.text },
  pct: { fontSize: 15, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
});
