import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { versionDefines } from './version.config.ts'

/**
 * What the app may load and call, whatever gets injected in the page. A new
 * API goes in connect-src. Build only: the dev server relies on inline scripts.
 */
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "manifest-src 'self'",
  [
    "connect-src 'self'",
    'https://sheets.googleapis.com',
    'https://www.googleapis.com',
    'https://script.googleapis.com',
    // The login plugin gives up an expired session there.
    'https://accounts.google.com',
    'https://api.ipify.org',
    'https://calendrier.api.gouv.fr',
  ].join(' '),
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  // Relative base: the same build runs from a web host and from the Capacitor
  // WebView (served from the APK assets). Navigation is hash-based, so no
  // server rewrite is needed either.
  base: './',
  plugins: [react(), tailwindcss(), contentSecurityPolicy],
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
