/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_WEB_CLIENT_ID: string
  readonly VITE_ADMIN_EMAILS?: string
  readonly VITE_APPS_SCRIPT_DEPLOYMENT_ID?: string
}

declare const __APP_VERSION__: string
declare const __APP_VERSION_CODE__: string
declare const __APP_BUILD_TIME__: string

interface ImportMeta {
  readonly env: ImportMetaEnv
}
