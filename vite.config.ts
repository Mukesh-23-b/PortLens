import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5173,
    allowedHosts: ['localhost', '127.0.0.1', '.loca.lt', '.trycloudflare.com'],
    proxy: {'/api': 'http://localhost:4174'}
  }
});
