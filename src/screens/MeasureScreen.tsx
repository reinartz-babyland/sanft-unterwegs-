import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BUCKETS_PER_SEC, formatDuration, formatNumber, summarize } from '../analysis';
import { ChartPanel } from '../components/ChartPanel';
import { InstallHint } from '../components/InstallHint';
import { LevelIcon } from '../components/LevelIcon';
import { ResultView } from '../components/ResultView';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import { LEVELS, levelFor, scaleFor } from '../levels';
import type { useRecorder } from '../recorder';
import { PLACEMENTS, defaultName, saveMeasurement, type Placement } from '../storage';
import { colors, spacing } from '../theme';

const DURATIONS: { label: string; sec: number | null }[] = [
  { label: '2 Minuten', sec: 120 },
  { label: '5 Minuten', sec: 300 },
  { label: 'Unbegrenzt', sec: null },
];
const COUNTDOWN_SEC = 5;

type Props = { rec: ReturnType<typeof useRecorder>; onSaved: () => void };

export function MeasureScreen({ rec, onSaved }: Props) {
  const [duration, setDuration] = useState<number | null>(120);
  const [placement, setPlacement] = useState<Placement>('kinderwagen');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const start = async () => {
    setError(null);
    setName('');
    const problem = await rec.start(duration, COUNTDOWN_SEC);
    if (problem) setError(problem);
  };

  const save = async () => {
    setSaving(true);
    const s = summarize(rec.buckets, scaleFor(placement));
    const createdAt = rec.startedAt || Date.now();
    await saveMeasurement({
      id: `${createdAt}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || defaultName(new Date(createdAt), placement),
      placement,
      createdAt,
      durationSec: s.durationSec,
      avgRms: s.avgRms,
      dominant: s.dominant.index,
      strongest: s.strongest.index,
      jolts: s.jolts,
      shares: s.shares,
      buckets: rec.buckets.slice(),
    });
    setSaving(false);
    rec.reset();
    onSaved();
  };

  // ── Countdown ───────────────────────────────────────────
  if (rec.state === 'countdown') {
    return (
      <View style={styles.center}>
        <Text style={styles.countdown}>{rec.countdown}</Text>
        <Text style={styles.countdownText}>Lege das Handy jetzt flach neben dein Kind.</Text>
        <Text style={styles.muted}>Die Messung startet automatisch.</Text>
        <View style={styles.row}>
          <Button title="Sofort starten" variant="secondary" onPress={rec.skipCountdown} />
          <Button title="Abbrechen" variant="ghost" onPress={rec.reset} />
        </View>
      </View>
    );
  }

  // ── Live-Messung ────────────────────────────────────────
  if (rec.state === 'recording') {
    const last = rec.buckets[rec.buckets.length - 1];
    const level = levelFor(last?.rms ?? 0, scaleFor(placement));
    const elapsed = rec.buckets.length / BUCKETS_PER_SEC;
    return (
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={[styles.liveCard, { borderColor: level.color }]}>
          <View style={styles.liveHead}>
            <View style={[styles.recDot]} />
            <Text style={styles.liveLabel}>Messung läuft</Text>
            <Text style={styles.timer}>
              {formatDuration(elapsed)}
              {rec.limitSec ? ` / ${formatDuration(rec.limitSec)}` : ''}
            </Text>
          </View>
          <View style={styles.liveLevel}>
            <LevelIcon level={level.index} size={64} badge />
            <View style={{ flex: 1 }}>
              <Text style={styles.liveTitle}>
                {level.emoji} {level.title}
              </Text>
              <Text style={styles.liveText}>{level.live}</Text>
            </View>
          </View>
          <LevelScale active={level.index} />
          <Text style={styles.tech}>aktuell {formatNumber(last?.rms ?? 0)} m/s²</Text>
        </Card>

        <Card>
          <SectionTitle>Seismograph</SectionTitle>
          <ChartPanel buckets={rec.buckets} version={rec.tick} live scale={scaleFor(placement)} />
        </Card>

        <Button title="Messung beenden" variant="danger" big onPress={rec.stop} />
        <Text style={styles.footnote}>Der Bildschirm bleibt während der Messung eingeschaltet.</Text>
      </ScrollView>
    );
  }

  // ── Ergebnis ────────────────────────────────────────────
  if (rec.state === 'done') {
    return (
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>Deine Auswertung</Text>
        <ResultView buckets={rec.buckets} scale={scaleFor(placement)} />
        <Card style={{ gap: spacing.m }}>
          <SectionTitle>Messung speichern</SectionTitle>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={defaultName(new Date(rec.startedAt || Date.now()), placement)}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={60}
            returnKeyType="done"
          />
          <Text style={styles.muted}>Wo lag das Handy?</Text>
          <View style={styles.chips}>
            {PLACEMENTS.map((p) => (
              <Chip key={p.id} label={`${p.emoji} ${p.label}`} selected={placement === p.id} onPress={() => setPlacement(p.id)} />
            ))}
          </View>
          <Button title={saving ? 'Speichere …' : 'Speichern'} onPress={save} disabled={saving} big />
          <Button title="Verwerfen" variant="ghost" onPress={rec.reset} />
        </Card>
      </ScrollView>
    );
  }

  // ── Start ───────────────────────────────────────────────
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Image
        source={require('../../assets/reinartz-logo.png')}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="Reinartz Babyland"
      />
      <InstallHint />
      <Text style={styles.h1}>Wie sanft fährt dein Kind?</Text>
      <Text style={styles.lead}>
        Leg dein Handy in den Kinderwagen oder in den Autositz. Die App misst die Erschütterungen und übersetzt sie in
        Vergleiche, die du kennst – von „wie in deinen Armen“ bis „Waschbrettpiste“.
      </Text>

      <Card style={{ gap: spacing.s }}>
        <SectionTitle>Wie lange messen?</SectionTitle>
        <View style={styles.chips}>
          {DURATIONS.map((d) => (
            <Chip key={d.label} label={d.label} selected={duration === d.sec} onPress={() => setDuration(d.sec)} />
          ))}
        </View>
        <SectionTitle>Wo liegt das Handy?</SectionTitle>
        <View style={styles.chips}>
          {PLACEMENTS.map((p) => (
            <Chip key={p.id} label={`${p.emoji} ${p.label}`} selected={placement === p.id} onPress={() => setPlacement(p.id)} />
          ))}
        </View>
      </Card>

      <Button title="Messung starten" big onPress={start} />
      {error && <Text style={styles.error}>{error}</Text>}

      <Card style={{ gap: spacing.s }}>
        <SectionTitle>So geht’s</SectionTitle>
        <Step n={1} text="Tippe auf „Messung starten“." />
        <Step n={2} text={`Du hast ${COUNTDOWN_SEC} Sekunden, um das Handy flach neben dein Kind zu legen – am besten auf die Matratze oder Sitzfläche, Display nach oben.`} />
        <Step n={3} text="Losfahren oder -schieben. Der Seismograph zeichnet die Erschütterungen live auf." />
        <Step n={4} text="Am Ende siehst du die Auswertung und kannst die Messung unter einem eigenen Namen speichern." />
      </Card>
    </ScrollView>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.step}>
      <Text style={styles.stepNum}>{n}</Text>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

function LevelScale({ active }: { active: number }) {
  return (
    <View style={styles.scale}>
      {LEVELS.map((l) => (
        <View
          key={l.index}
          style={[styles.scaleCell, { backgroundColor: l.color, opacity: l.index === active ? 1 : 0.28 }, l.index === active && styles.scaleActive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.m, gap: spacing.m, paddingBottom: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.l, gap: spacing.m },
  h1: { fontSize: 28, fontWeight: '800', color: colors.text },
  logo: { width: 130, height: 52, alignSelf: 'flex-start' },
  lead: { fontSize: 16, lineHeight: 23, color: colors.textMuted },
  muted: { fontSize: 14, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, marginBottom: spacing.s },
  row: { flexDirection: 'row', gap: spacing.s, marginTop: spacing.m },
  error: { color: colors.danger, fontSize: 15, textAlign: 'center' },
  countdown: { fontSize: 120, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] },
  countdownText: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  liveCard: { borderWidth: 2, gap: spacing.m },
  liveHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger },
  liveLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textMuted },
  timer: { fontSize: 18, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  liveLevel: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  liveTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  liveText: { fontSize: 16, lineHeight: 22, color: colors.text, marginTop: 2 },
  tech: { fontSize: 12, color: colors.textMuted, textAlign: 'right' },
  scale: { flexDirection: 'row', gap: 4 },
  scaleCell: { flex: 1, height: 10, borderRadius: 5 },
  scaleActive: { height: 14, marginTop: -2 },
  footnote: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
  step: { flexDirection: 'row', gap: spacing.s, alignItems: 'flex-start' },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    color: colors.primaryText,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '700',
    overflow: 'hidden',
  },
  stepText: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.text },
});
