import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

const DISMISS_KEY = 'hinweis:homebildschirm:aus';

function shouldShow(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isIOS = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  const standalone = nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
  if (!isIOS || standalone) return false;
  try {
    return window.localStorage.getItem(DISMISS_KEY) !== '1';
  } catch {
    return true;
  }
}

/**
 * Nur im iPhone-Browser: Tipp, die Web-App zum Home-Bildschirm hinzuzufügen.
 * Dann startet sie wie eine App – und Safari löscht die gespeicherten Messungen nicht nach 7 Tagen ohne Nutzung.
 */
export function InstallHint() {
  const [visible, setVisible] = useState(shouldShow);
  if (!visible) return null;
  const close = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // egal
    }
    setVisible(false);
  };
  return (
    <View style={styles.box}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.title}>📲 Als App auf dein iPhone holen</Text>
        <Text style={styles.text}>
          Tippe unten in Safari auf <Text style={styles.b}>Teilen</Text> (□↑) und dann auf{' '}
          <Text style={styles.b}>„Zum Home-Bildschirm“</Text>. So startest du „Sanft unterwegs“ wie eine App, und deine
          gespeicherten Messungen bleiben sicher erhalten.
        </Text>
      </View>
      <Pressable onPress={close} hitSlop={10} accessibilityLabel="Hinweis schließen">
        <Text style={styles.close}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: spacing.s,
    backgroundColor: '#EAF5FB',
    borderColor: '#BFE0F0',
    borderWidth: 1,
    borderRadius: radius.m,
    padding: spacing.m,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  b: { fontWeight: '700' },
  close: { fontSize: 18, color: colors.textMuted, paddingHorizontal: 4 },
});
