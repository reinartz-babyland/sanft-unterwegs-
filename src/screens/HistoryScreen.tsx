import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDuration, formatNumber } from '../analysis';
import { DistributionBar } from '../components/Distribution';
import { LevelIcon } from '../components/LevelIcon';
import { ResultView } from '../components/ResultView';
import { Button, Card, SectionTitle } from '../components/ui';
import { LEVELS, scaleFor } from '../levels';
import {
  PLACEMENTS,
  deleteMeasurement,
  listMeasurements,
  loadMeasurement,
  renameMeasurement,
  type Measurement,
  type MeasurementMeta,
} from '../storage';
import { colors, radius, spacing } from '../theme';

const MAX_COMPARE = 3;

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Abbrechen', style: 'cancel' },
    { text: 'Löschen', style: 'destructive', onPress: onYes },
  ]);
}

export function HistoryScreen() {
  const [list, setList] = useState<MeasurementMeta[] | null>(null);
  const [open, setOpen] = useState<Measurement | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  const reload = useCallback(async () => setList(await listMeasurements()), []);
  useEffect(() => {
    reload();
  }, [reload]);

  if (open) return <Detail m={open} onBack={() => { setOpen(null); reload(); }} />;

  if (comparing && list) {
    return (
      <CompareView
        items={list.filter((m) => selected.includes(m.id))}
        onBack={() => setComparing(false)}
      />
    );
  }

  if (!list) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < MAX_COMPARE ? [...s, id] : s));

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.headRow}>
        <Text style={styles.h1}>Meine Messungen</Text>
        {list.length >= 2 && (
          <Pressable
            onPress={() => {
              setCompareMode((c) => !c);
              setSelected([]);
            }}
            hitSlop={8}
          >
            <Text style={styles.link}>{compareMode ? 'Fertig' : 'Vergleichen'}</Text>
          </Pressable>
        )}
      </View>

      {list.length === 0 && (
        <Card style={{ alignItems: 'center', gap: spacing.s, paddingVertical: spacing.xl }}>
          <LevelIcon level={0} size={48} />
          <Text style={styles.emptyTitle}>Noch keine Messungen</Text>
          <Text style={styles.muted}>Starte deine erste Messung im Tab „Messen“.</Text>
        </Card>
      )}

      {compareMode && (
        <Text style={styles.muted}>Wähle bis zu {MAX_COMPARE} Messungen aus, die du nebeneinander sehen möchtest.</Text>
      )}

      {list.map((m) => {
        const isSel = selected.includes(m.id);
        const place = PLACEMENTS.find((p) => p.id === m.placement);
        return (
          <Pressable
            key={m.id}
            onPress={async () => (compareMode ? toggle(m.id) : setOpen(await loadMeasurement(m)))}
            style={({ pressed }) => [styles.item, isSel && styles.itemSel, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.itemHead}>
              {compareMode ? (
                <View style={[styles.check, isSel && styles.checkOn]}>{isSel && <Text style={styles.checkMark}>✓</Text>}</View>
              ) : (
                <LevelIcon level={m.dominant} size={40} badge />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {m.name}
                </Text>
                <Text style={styles.itemMeta}>
                  {place?.emoji} {place?.label} · {new Date(m.createdAt).toLocaleDateString('de-DE')} · {formatDuration(m.durationSec)}
                </Text>
              </View>
            </View>
            <Text style={styles.itemVerdict}>
              Überwiegend: <Text style={{ fontWeight: '700' }}>{LEVELS[m.dominant].title}</Text>
            </Text>
            <DistributionBar shares={m.shares} height={10} />
          </Pressable>
        );
      })}

      {compareMode && (
        <Button
          title={selected.length < 2 ? 'Mindestens 2 auswählen' : `${selected.length} Messungen vergleichen`}
          disabled={selected.length < 2}
          onPress={() => setComparing(true)}
          big
        />
      )}
    </ScrollView>
  );
}

function Detail({ m, onBack }: { m: Measurement; onBack: () => void }) {
  const [name, setName] = useState(m.name);
  const place = PLACEMENTS.find((p) => p.id === m.placement);
  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack} hitSlop={8}>
        <Text style={styles.link}>◀ Alle Messungen</Text>
      </Pressable>
      <TextInput
        value={name}
        onChangeText={setName}
        onEndEditing={() => name.trim() && renameMeasurement(m.id, name.trim())}
        onBlur={() => name.trim() && renameMeasurement(m.id, name.trim())}
        style={styles.titleInput}
        maxLength={60}
        accessibilityLabel="Name der Messung"
      />
      <Text style={styles.muted}>
        {place?.emoji} {place?.label} · {new Date(m.createdAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} Uhr
        · ✎ Name antippen zum Ändern
      </Text>
      <ResultView buckets={m.buckets} scale={scaleFor(m.placement)} />
      <Button
        title="Messung löschen"
        variant="ghost"
        onPress={() =>
          confirm('Messung löschen?', `„${m.name}“ wird endgültig entfernt.`, async () => {
            await deleteMeasurement(m.id);
            onBack();
          })
        }
      />
    </ScrollView>
  );
}

function CompareView({ items, onBack }: { items: MeasurementMeta[]; onBack: () => void }) {
  const calmest = items.reduce((a, b) => (b.avgRms < a.avgRms ? b : a), items[0]);
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Pressable onPress={onBack} hitSlop={8}>
        <Text style={styles.link}>◀ Zurück</Text>
      </Pressable>
      <Text style={styles.h1}>Vergleich</Text>
      {items.length > 1 && (
        <Card style={[styles.winner, { borderColor: LEVELS[calmest.dominant].color }]}>
          <Text style={styles.winnerLabel}>Am sanftesten</Text>
          <Text style={styles.winnerName}>{calmest.name}</Text>
        </Card>
      )}
      {new Set(items.map((m) => scaleFor(m.placement))).size > 1 && (
        <Text style={styles.muted}>
          Hinweis: Kinderwagen und Auto werden mit eigenen Skalen bewertet, weil ein Auto viel stärker federt. Die Stufen
          sind daher nur innerhalb derselben Situation direkt vergleichbar. „Am sanftesten“ richtet sich nach der
          tatsächlich gemessenen Erschütterung (Ø m/s²).
        </Text>
      )}
      {items.map((m) => {
        const place = PLACEMENTS.find((p) => p.id === m.placement);
        return (
          <Card key={m.id} style={{ gap: spacing.s }}>
            <View style={styles.itemHead}>
              <LevelIcon level={m.dominant} size={40} badge />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{m.name}</Text>
                <Text style={styles.itemMeta}>
                  {place?.emoji} {place?.label} · {formatDuration(m.durationSec)}
                </Text>
              </View>
            </View>
            <View style={styles.cmpRow}>
              <CmpStat label="Überwiegend" value={LEVELS[m.dominant].title} />
              <CmpStat label="Stärkste Stelle" value={LEVELS[m.strongest].title} />
            </View>
            <View style={styles.cmpRow}>
              <CmpStat label="Ø Erschütterung" value={`${formatNumber(m.avgRms)} m/s²`} />
              <CmpStat label="Kräftige Stöße" value={String(m.jolts)} />
            </View>
            <SectionTitle>Verteilung</SectionTitle>
            <DistributionBar shares={m.shares} />
          </Card>
        );
      })}
    </ScrollView>
  );
}

function CmpStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.itemMeta}>{label}</Text>
      <Text style={styles.cmpValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.m, gap: spacing.m, paddingBottom: spacing.xl },
  h1: { fontSize: 28, fontWeight: '800', color: colors.text },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { fontSize: 16, fontWeight: '600', color: colors.primary },
  muted: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.l,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.m,
    gap: spacing.s,
  },
  itemSel: { borderColor: colors.primary, borderWidth: 2 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  itemName: { fontSize: 17, fontWeight: '700', color: colors.text },
  itemMeta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  itemVerdict: { fontSize: 14, color: colors.text },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkMark: { color: colors.primaryText, fontWeight: '800' },
  titleInput: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  winner: { borderWidth: 2, alignItems: 'center', gap: 4 },
  winnerLabel: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  winnerName: { fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center' },
  cmpRow: { flexDirection: 'row', gap: spacing.m },
  cmpValue: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
});
