import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  build: {
    rollupOptions: {
      output: {
        // مكتبات الطرف الثالث نادراً ما تتغيّر بين نشر وآخر (عكس كود الصفحات) —
        // فصلها بحزم ثابتة يخلي المتصفح يحتفظ بكاش لها حتى لو تغيّر كود المشروع.
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-motion": ["framer-motion", "gsap"],
          "vendor-query": ["@tanstack/react-query"],
        },
      },
    },
  },
});
