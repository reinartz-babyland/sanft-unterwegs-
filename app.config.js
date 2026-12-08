// Ergänzt app.json. EXPO_BASE_URL wird gesetzt, wenn die Web-App in einem Unterordner liegt
// (z. B. GitHub Pages: https://<name>.github.io/sanft-unterwegs/ → EXPO_BASE_URL=/sanft-unterwegs).
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...(config.experiments ?? {}),
    baseUrl: process.env.EXPO_BASE_URL || '',
  },
});
