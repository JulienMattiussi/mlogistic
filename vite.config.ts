import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { versionDefines } from './version.config.ts'

export default defineConfig({
  // Relative base: the same build runs from a web host and from the Capacitor
  // WebView (served from the APK assets). Navigation is hash-based, so no
  // server rewrite is needed either.
  base: './',
  plugins: [react(), tailwindcss()],
  define: versionDefines,
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    port: 4250,
    strictPort: true,
  },
  preview: {
    port: 4250,
    strictPort: true,
  },
})
