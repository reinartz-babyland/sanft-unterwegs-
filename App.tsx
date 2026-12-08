import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LevelIcon } from './src/components/LevelIcon';
import { useRecorder } from './src/recorder';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { InfoScreen } from './src/screens/InfoScreen';
import { MeasureScreen } from './src/screens/MeasureScreen';
import { colors } from './src/theme';

type Tab = 'messen' | 'verlauf' | 'info';

const TABS: { id: Tab; label: string; icon: number }[] = [
  { id: 'messen', label: 'Messen', icon: 4 },
  { id: 'verlauf', label: 'Verlauf', icon: 2 },
  { id: 'info', label: 'Stufen', icon: 0 },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('messen');
  const [historyKey, setHistoryKey] = useState(0);
  const rec = useRecorder();
  // Während einer Messung bleibt man auf dem Mess-Bildschirm
  const locked = rec.state === 'countdown' || rec.state === 'recording';

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
        <View style={styles.content}>
          {tab === 'messen' && (
            <MeasureScreen
              rec={rec}
              onSaved={() => {
                setHistoryKey((k) => k + 1);
                setTab('verlauf');
              }}
            />
          )}
          {tab === 'verlauf' && <HistoryScreen key={historyKey} />}
          {tab === 'info' && <InfoScreen />}
        </View>
        <SafeAreaView edges={['bottom']} style={styles.tabBar}>
          {TABS.map((t) => {
            const active = tab === t.id;
            const disabled = locked && t.id !== 'messen';
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active, disabled }}
                disabled={disabled}
                onPress={() => {
                  if (t.id === 'verlauf') setHistoryKey((k) => k + 1);
                  setTab(t.id);
                }}
                style={[styles.tab, disabled && { opacity: 0.35 }]}
              >
                <LevelIcon level={t.icon} size={26} color={active ? colors.primary : colors.textMuted} />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: 'center', paddingBottom: 6, gap: 2 },
  tabLabel: { fontSize: 12, color: colors.textMuted },
  tabLabelActive: { color: colors.primary, fontWeight: '700' },
});
