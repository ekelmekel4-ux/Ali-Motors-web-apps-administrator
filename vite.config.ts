import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import { CURRENT_RELEASE } from './src/release';

/**
 * Hasilkan /version.json dari src/release.ts supaya semua perangkat
 * selalu membaca info versi terbaru dari server.
 */
function releaseManifestPlugin(): Plugin {
  const payload = JSON.stringify(CURRENT_RELEASE, null, 2);

  const serveVersion = (req: any, res: any) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0, must-revalidate');
    res.end(payload);
  };

  return {
    name: 'ali-motor-release-manifest',
    configureServer(server) {
      server.middlewares.use('/version.json', serveVersion);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/version.json', serveVersion);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: payload });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), releaseManifestPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
