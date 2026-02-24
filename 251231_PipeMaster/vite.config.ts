import path from 'path';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 프로덕션 빌드 시 import map 제거 플러그인
function removeImportMap(): Plugin {
  return {
    name: 'remove-import-map',
    transformIndexHtml(html, ctx) {
      // 프로덕션 빌드에서만 import map 제거
      if (ctx.bundle) {
        // import map 스크립트 태그 제거
        html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/g, '');
      }
      return html;
    }
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), removeImportMap()],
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
            // 객체 형태로 manualChunks 정의 (의존성 순서 보장)
            manualChunks: {
              // React는 메인 번들에 포함 (분리하지 않음)
              'vendor-supabase': ['@supabase/supabase-js'],
              'vendor-charts': ['recharts'],
              'vendor-ui': ['lucide-react'],
              'vendor-google': ['@google/genai'],
              'vendor-motion': ['motion', 'motion/react'],
            }
          }
        },
        chunkSizeWarningLimit: 500,
      }
    };
});
