/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_WEB_CLIENT_ID: string
  readonly VITE_ADMIN_EMAILS?: string
  readonly VITE_APPS_SCRIPT_DEPLOYMENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
