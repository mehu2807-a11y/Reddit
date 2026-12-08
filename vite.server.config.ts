import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, './src/shared'),
      '@server': path.resolve(__dirname, './src/server'),
    },
  },
  ssr: {
    noExternal: /^(?!node:)/,
  },
  build: {
    ssr: path.resolve(__dirname, 'src/server/index.ts'),
    outDir: 'dist/server',
    emptyOutDir: true,
    target: 'node22',
    minify: false,
    rollupOptions: {
      external: [/^node:/],
      output: {
        format: 'cjs',
        entryFileNames: 'index.cjs',
      },
    },
  },
});
