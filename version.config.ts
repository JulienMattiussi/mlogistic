/**
 * Which build runs on the phone, shown in the settings: `make apk` sets these
 * variables for the web build (`Dockerfile.android`); elsewhere, « dev ».
 * Shared by the Vite and Vitest configs.
 */
export const versionDefines = {
  __APP_VERSION__: JSON.stringify(process.env.APP_VERSION ?? 'dev'),
  __APP_VERSION_CODE__: JSON.stringify(process.env.APP_VERSION_CODE ?? ''),
  __APP_BUILD_TIME__: JSON.stringify(process.env.APP_BUILD_TIME ?? ''),
}
