import { createReadStream } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/fossil-noir/3d/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: 'game.html',
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core')) return 'three-core';
          if (id.includes('/three/build/three.module')) return 'three-webgl';
        }
      }
    }
  },
  server: { host: '0.0.0.0' },
  plugins: [{
    name: 'shared-chapter-art',
    configureServer(server) {
      // Mirror the sibling asset served by Pages, without copying it into the build.
      server.middlewares.use('/fossil-noir/assets/environment-atlas.png', (_req, res, next) => {
        res.setHeader('Content-Type', 'image/png');
        createReadStream(new URL('../assets/environment-atlas.png', import.meta.url)).on('error', next).pipe(res);
      });
    }
  }]
});
