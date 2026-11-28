import { defineConfig } from 'vite';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

// Character reference photos live in public/assets/references/ so the dev
// server can read them while modelling, but they must never ship in a build.
export default defineConfig({
  base: './', // relative paths so the desktop app can load dist/ from disk
  build: { chunkSizeWarningLimit: 800 },
  plugins: [{
    name: 'strip-reference-photos',
    apply: 'build',
    closeBundle() {
      rmSync(resolve(__dirname, 'dist/assets/references'), { recursive: true, force: true });
    },
  }],
});
