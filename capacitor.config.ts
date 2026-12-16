import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'dev.yavadeus.mlogistic',
  appName: 'mLogistic',
  webDir: 'dist',
  plugins: {
    // Google only: the other providers' SDKs (Facebook's adds advertising
    // permissions and an activity any web page can open) stay out of the APK.
    SocialLogin: {
      providers: { google: true, facebook: false, apple: false, twitter: false },
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_mlogistic',
      iconColor: '#B7E1CD',
    },
  },
}

export default config
