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

## Veröffentlichen (Web-App per QR-Code)
Die App läuft im Browser: Der QR-Code im Laden öffnet die Seite, und Kunden können sie über
„Teilen → Zum Home-Bildschirm“ wie eine App installieren.

**Automatisch über GitHub Pages:** Der Workflow `.github/workflows/deploy-web.yml` baut die Web-App bei jedem Push
auf `main` und veröffentlicht sie. Einmalig musst du im Repository unter **Settings → Pages → Source** die Option
**„GitHub Actions“** auswählen. Danach ist die App erreichbar unter `https://<benutzername>.github.io/<repository-name>/`.

**Auf eigenem Webspace** (z. B. app.reinartz-babyland.de): Mit `npm run build:web` entsteht der Ordner `dist/`.
Seinen Inhalt lädst du auf den Webspace hoch. Wichtig: Die Seite muss über **https** laufen, sonst liefert Safari
keine Bewegungsdaten. Liegt die App in einem Unterordner, baust du mit `EXPO_BASE_URL=/unterordner npm run build:web`.

**Gut zu wissen:** Messungen werden im Browser gespeichert. Safari löscht solche Daten nach 7 Tagen ohne Besuch, es sei
denn, die App wurde zum Home-Bildschirm hinzugefügt. Darauf weist die App iPhone-Nutzer hin.
