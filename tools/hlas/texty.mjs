// Vypíše všechno, co appka čte nahlas (src/voice/catalog.ts), jako JSON pro nahraj.py.
//   node tools/hlas/texty.mjs > texty.json
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const vite = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const { everythingSaid } = await vite.ssrLoadModule('/src/voice/catalog.ts');
  const { parseScript, speakable } = await vite.ssrLoadModule('/src/voice/text.ts');
  const say = ({ text, intro }) => ({ intro: intro && speakable(intro), lines: parseScript(text).map((l) => [l.speaker, speakable(l.text)]).filter(([, t]) => t) });
  process.stdout.write(JSON.stringify((await everythingSaid()).map((s) => ({ ...s, say: say(s) }))));
} finally {
  await vite.close();
}
