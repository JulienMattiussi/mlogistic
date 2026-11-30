import { Capacitor, registerPlugin } from '@capacitor/core'

interface DiscordSharePlugin {
  share(options: {
    text: string
    /** PNG, base64 without the data: prefix; none for a message alone. */
    image?: string
    fileName?: string
  }): Promise<{ target: 'discord' | 'chooser' }>
}

/** Native side: android/app/src/main/java/.../DiscordSharePlugin.java. */
const DiscordShare = registerPlugin<DiscordSharePlugin>('DiscordShare')

export type ShareTarget = 'discord' | 'chooser' | 'download'

/**
 * Hands a message (and an image) to Discord: its share screen opens with
 * them, the user picks the conversation there (Discord's sharing shortcut IDs
 * are undocumented: neither a conversation's nor a person's ID preselects
 * it). Android's share menu when Discord is missing. In a browser: the image
 * downloaded (if any), the message copied.
 */
export async function shareToDiscord(options: {
  text: string
  image?: string
  fileName?: string
}): Promise<ShareTarget> {
  if (Capacitor.isNativePlatform()) {
    const { target } = await DiscordShare.share(options)
    return target
  }
  if (options.image) {
    const link = document.createElement('a')
    link.href = `data:image/png;base64,${options.image}`
    link.download = options.fileName ?? 'image.png'
    link.click()
  }
  await navigator.clipboard?.writeText(options.text).catch(() => undefined)
  return 'download'
}
