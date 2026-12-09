import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LevelIcon } from '../components/LevelIcon';
import { Card, SectionTitle } from '../components/ui';
import { LEVELS, SCALES, levelRange, type Scale } from '../levels';
import { colors, spacing } from '../theme';

export function InfoScreen() {
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.h1}>Die Stufen</Text>
      <Text style={styles.lead}>
        Jede Messung wird in eine von sechs Stufen eingeordnet. Die Symbole zeigen die Stärke auf einen Blick: Eine sanfte
        Welle steht für ruhiges Liegen, eine zackige Linie für starke Erschütterung.
      </Text>

      <Card style={{ gap: spacing.m }}>
        {LEVELS.map((l) => (
          <View key={l.index} style={styles.level}>
            <LevelIcon level={l.index} size={44} badge />
            <View style={{ flex: 1 }}>
              <Text style={styles.levelTitle}>
                {l.emoji} {l.title}
              </Text>
              <Text style={styles.levelText}>{l.live}</Text>
              {(Object.keys(SCALES) as Scale[]).map((sc) => (
                <Text key={sc} style={styles.levelRange}>
                  {SCALES[sc].label}: {levelRange(l, sc)}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </Card>

      <Card style={{ gap: spacing.s }}>
        <SectionTitle>Der Seismograph</SectionTitle>
        <Text style={styles.p}>
          Wie bei einem Seismographen zeigt die Linie jeden Ausschlag: Je höher und dichter, desto stärker wurde dein Kind
          durchgeschüttelt. Die Farbe entspricht der jeweiligen Stufe.
        </Text>
        <Text style={styles.p}>
          Sichtbar sind immer <Text style={styles.b}>2 Minuten</Text>. Misst du länger (5 Minuten oder unbegrenzt), holst du mit
          dem Schieber unter dem Diagramm die Zeit davor ins Bild.
        </Text>
        <View style={styles.markerRow}>
          <LevelIcon level={4} size={26} badge />
          <Text style={styles.p}>
            <Text style={styles.b}>stärkste</Text> markiert die heftigste Stelle im sichtbaren Ausschnitt.
          </Text>
        </View>
        <View style={styles.markerRow}>
          <LevelIcon level={0} size={26} badge />
          <Text style={styles.p}>
            <Text style={styles.b}>ruhigste</Text> markiert die sanfteste Stelle.
          </Text>
        </View>
      </Card>

      <Card style={{ gap: spacing.s }}>
        <SectionTitle>Tipps für genaue Messungen</SectionTitle>
        <Text style={styles.p}>• Lege das Handy flach dorthin, wo dein Kind liegt, z. B. auf die Matratze oder die Sitzfläche.</Text>
        <Text style={styles.p}>• Das Handy sollte nicht frei herumrutschen können.</Text>
        <Text style={styles.p}>• Vergleiche Kinderwagen oder Sitze am besten auf derselben Strecke.</Text>
        <Text style={styles.p}>• Der Bildschirm bleibt während der Messung an. Bitte das Handy nicht sperren.</Text>
      </Card>

      <Card style={{ gap: spacing.s }}>
        <SectionTitle>Wichtig</SectionTitle>
        <Text style={styles.p}>
          Diese App ist eine Orientierungshilfe und kein medizinisches Messgerät. Die Vergleiche sind anschauliche
          Einordnungen, keine Grenzwerte. Alle Messungen bleiben ausschließlich auf deinem Gerät, ohne Konto und ohne Cloud. Tipp für das iPhone: Füge die App über „Teilen → Zum Home-Bildschirm“ hinzu, damit Safari deine Messungen nicht nach längerer Pause löscht.
        </Text>
      </Card>

      <View style={styles.footerBox}>
        <Text style={styles.footer}>Präsentiert von</Text>
        <Image
          source={require('../../assets/reinartz-logo.png')}
          style={styles.footerLogo}
          resizeMode="contain"
          accessibilityLabel="Reinartz Babyland"
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.m, gap: spacing.m, paddingBottom: spacing.xl },
  h1: { fontSize: 28, fontWeight: '800', color: colors.text },
  lead: { fontSize: 16, lineHeight: 23, color: colors.textMuted },
  level: { flexDirection: 'row', gap: spacing.m, alignItems: 'center' },
  levelTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  levelText: { fontSize: 14, lineHeight: 20, color: colors.text, marginTop: 2 },
  levelRange: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  p: { fontSize: 15, lineHeight: 22, color: colors.text, flex: 1 },
  b: { fontWeight: '700' },
  markerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  footerBox: { alignItems: 'center', gap: spacing.s, marginTop: spacing.m },
  footer: { textAlign: 'center', fontSize: 13, color: colors.textMuted },
  footerLogo: { width: 200, height: 80 },
});
