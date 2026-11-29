// Colours read the same CSS variables as the rest of the app, so light/dark/accent keep working.
const c = (v) => `color-mix(in srgb, var(${v}) calc(<alpha-value> * 100%), transparent)`;
export default { content: ['./index.html', './src/**/*.{ts,tsx}'], theme: { extend: { colors: { bg: c('--bg'), card: c('--card'), fg: c('--text'), muted: c('--muted'), accent: c('--accent'), line: c('--line'), up: c('--green'), down: c('--red') } } }, plugins: [] };
