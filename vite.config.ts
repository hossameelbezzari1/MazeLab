import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const rawHost = (env.API_HOST || '127.0.0.1').trim();
  const proxyHost = rawHost === '0.0.0.0' ? '127.0.0.1' : rawHost;
  const apiPort = (env.API_PORT || env.VITE_API_PORT || '8000').trim();

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': '/resources/js',
      },
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: `http://${proxyHost}:${apiPort}`,
          changeOrigin: true,
        },
        '/ws': {
          target: `ws://${proxyHost}:${apiPort}`,
          ws: true,
        },
      },
    },
  };
});
