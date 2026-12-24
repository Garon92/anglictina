/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { g92Pwa, g92NotFoundPage } from './src/kit/pwa.ts';
import { tieShort } from './src/lib/cz.ts';

/** A maturita app is for teenagers, not kids: manifest categories = education only. */
function withCategories<T extends { manifest?: Record<string, unknown> }>(o: T): T {
  return { ...o, manifest: { ...o.manifest, categories: ['education'] } };
}

/**
 * Czech texts written in the code: a one-letter word is tied to the next one by a non-breaking space.
 * Only lines with Czech letters are touched; in the code around them it is a space like any other.
 * Texts from src/data go through `cz()` when they are shown.
 */
function czechTypography(): Plugin {
  return {
    name: 'czech-typography',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0];
      if (!/\/src\/(?!kit\/|data\/).*\.tsx?$/.test(file) || file.includes('.test.')) return;
      return { code: code.replace(/^.*[áčďéěíňóřšťúůýž].*$/gim, tieShort), map: null };
    },
  };
}

export default defineConfig({
  base: '/anglictina/',
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  plugins: [
    czechTypography(),
    react(),
    tailwindcss(),
    VitePWA(
      withCategories(g92Pwa('anglictina', {
        description: 'Denní lekce na míru, slovíčka, gramatika, čtení, poslech, psaní a cvičné didaktické testy k maturitě z angličtiny.',
        themeColor: '#fafaf8',
        backgroundColor: '#f3f3f0',
        // Recordings are kept one by one as they are played or downloaded (src/voice/recordings.ts).
        globIgnores: ['audio/**'],
        // Registered manually (src/pwa.ts) with an "update available" prompt, so an exam is never reloaded mid-way.
        // The service worker keeps its historic URL /anglictina/sw.js, so older installs update in place.
        extra: { registerType: 'prompt', injectRegister: false, filename: 'sw.js' },
      })),
    ),
    // dist/404.html = the app itself, so unknown deep links render the in-app "Tahle stránka neexistuje".
    g92NotFoundPage('anglictina', { spa: true }),
  ],
  build: {
    outDir: 'dist',
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
