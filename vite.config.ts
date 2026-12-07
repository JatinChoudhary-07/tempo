import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    // Local wallpaper folders can contain files the OS temporarily locks,
    // which kills chokidar on Windows. They are not part of the app bundle.
    watch: { ignored: ['**/Static/**', '**/*.tsbuildinfo'] },
  },
});
