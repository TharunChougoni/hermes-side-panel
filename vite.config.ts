import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import os from 'os';

function readHermesEnv(key: string): string | undefined {
  const direct = process.env[key];
  if (direct && direct.trim()) return direct.trim();

  const envPath = path.join(os.homedir(), '.hermes', '.env');
  if (!fs.existsSync(envPath)) return undefined;
  const text = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx === -1) continue;
    const name = line.slice(0, idx).trim();
    if (name !== key) continue;
    return line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return undefined;
}

const hermesPort = readHermesEnv('API_SERVER_PORT') || '8642';
const hermesKey = readHermesEnv('API_SERVER_KEY');

export default defineConfig({
  // Tauri loads the built app from a custom protocol/file-like origin.
  // Relative asset paths prevent the release binary from showing a white screen.
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      // Browser-first debug path. The Vite dev server injects the local
      // API_SERVER_KEY server-side so the web app can exercise real Hermes
      // endpoints without exposing the secret to client JS.
      '/hermes-api': {
        target: `http://127.0.0.1:${hermesPort}`,
        changeOrigin: true,
        rewrite: (route) => route.replace(/^\/hermes-api/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            // Browser Origin points at Vite (127.0.0.1:5173), which Hermes
            // correctly rejects when called directly. Vite is our trusted
            // local dev proxy, so strip Origin and add auth server-side.
            proxyReq.removeHeader('origin');
            if (hermesKey) proxyReq.setHeader('Authorization', `Bearer ${hermesKey}`);
          });
        },
      },
    },
  },
});
