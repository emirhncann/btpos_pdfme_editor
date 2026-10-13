import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/sablon-editor/',
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
  server: {
    port: 5175,
    open: '/sablon-editor/',
  },
});
