import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes('node_modules')) {
                // React core
                if (id.includes('/react-dom') || id.includes('/react/')) {
                  return 'vendor-react';
                }
                // Supabase
                if (id.includes('@supabase')) {
                  return 'vendor-supabase';
                }
                // Firebase
                if (id.includes('firebase')) {
                  return 'vendor-firebase';
                }
                // Charts
                if (id.includes('recharts') || id.includes('d3-')) {
                  return 'vendor-charts';
                }
                // Excel
                if (id.includes('exceljs')) {
                  return 'vendor-excel';
                }
                // PDF
                if (id.includes('pdf-lib')) {
                  return 'vendor-pdf';
                }
                // UI icons
                if (id.includes('lucide-react')) {
                  return 'vendor-ui';
                }
                // Google AI
                if (id.includes('@google/genai')) {
                  return 'vendor-google';
                }
              }
            }
          }
        },
        chunkSizeWarningLimit: 500,
      }
    };
});
