import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  },
  define: {
    'process.env.SHOPIFY_API_KEY': JSON.stringify(process.env.SHOPIFY_API_KEY || '9bd719ba7b635962986e49784cf87c29'),
    'import.meta.env.VITE_SHOPIFY_API_KEY': JSON.stringify(process.env.SHOPIFY_API_KEY || '9bd719ba7b635962986e49784cf87c29')
  }
})