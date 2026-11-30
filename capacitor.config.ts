import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'dev.yavadeus.mlogistic',
  appName: 'mLogistic',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_mlogistic',
      iconColor: '#B7E1CD',
    },
  },
}

export default config
