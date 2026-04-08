import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Standalone embeddable widget bundle config
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist/widget',
    lib: {
      entry: 'widget/main.jsx',
      name: 'CookingAssistantWidget',
      fileName: () => 'cooking-assistant-widget.js',
      formats: ['iife'],
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
});
