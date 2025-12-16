import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    // Load các biến môi trường từ file .env.local tại thư mục hiện tại (process.cwd())
    const env = loadEnv(mode, process.cwd(), '');

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      
      resolve: {
        alias: {
          // Trỏ alias @ vào thẳng thư mục src
          '@': path.resolve(process.cwd(), './src'),
        }
      }
    };
});