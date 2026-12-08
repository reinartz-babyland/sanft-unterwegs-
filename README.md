# Sanft unterwegs (Arbeitstitel)

Eine iOS-App (Expo / React Native), die mit dem Bewegungssensor des iPhones misst, wie stark ein Baby
im Kinderwagen oder Autositz durchgeschüttelt wird, und das in verständliche Vergleiche übersetzt.

## Funktionen
- **Messen**: Dauer wählen (2 Min, 5 Min, unbegrenzt) sowie den Ort (Kinderwagen, Autositz …).
  Danach bleiben 5 Sekunden Zeit, um das Handy hinzulegen.
- **Live-Seismograph** mit Farben je Stufe. Sichtbar sind immer 2 Minuten, mit einem Schieber holt man frühere Zeit ins Bild.
- **Markierungen** für die stärkste und ruhigste Stelle, mit Symbolen von „sanfte Welle“ bis „zackige Linie“.
- **Auswertung**, z. B. „Dein Kind lag überwiegend so weich, als würdest du es in den Armen tragen.“
- **Verlauf** mit eigenen Namen (lokal auf dem Gerät, ohne Konto und ohne Cloud) und **Vergleich** von bis zu 3 Messungen.
- Der Bildschirm bleibt während der Messung an.

## Wo man was anpasst
| Was | Datei |
|---|---|
| Farben (aus dem Reinartz-Babyland-Logo) | `src/theme.ts` |
| Logo, App-Icon | `assets/reinartz-logo.png`, `assets/icon.png` |
| Stufen: Texte, Emojis, Grenzwerte | `src/levels.ts` |
| Messung und Signalverarbeitung | `src/recorder.ts`, `src/motion.ts` (iOS), `src/motion.web.ts` (Browser) |

## Starten
```bash
npm install
npx expo start          # QR-Code mit der Kamera scannen → öffnet in Expo Go
npx expo start --web    # Browser-Version
```

## Veröffentlichen
- iOS (TestFlight / App Store): `npx eas-cli@latest build -p ios`, danach `npx eas-cli@latest submit -p ios`.
  Dafür ist ein Apple-Developer-Account nötig.
- Web-Version: `npx expo export --platform web` erzeugt den Ordner `dist/`. Er muss über **https** gehostet werden,
  sonst liefert Safari keine Bewegungsdaten.
