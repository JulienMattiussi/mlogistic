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

export type ShareTarget = 'discord' | 'chooser' | 'system' | 'download'

/**
 * Hands a message (and an image) to Discord: its share screen opens with
 * them, the user picks the conversation there (Discord's sharing shortcut IDs
 * are undocumented: neither a conversation's nor a person's ID preselects
 * it). Android's share menu when Discord is missing. In a browser: the
 * system's share menu where there is one (iPhone, Android), else the image
 * downloaded (if any) and the message copied.
 */
function pngFile(base64: string, name: string): File {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  return new File([bytes], name, { type: 'image/png' })
}

export async function shareToDiscord(options: {
  text: string
  image?: string
  fileName?: string
}): Promise<ShareTarget> {
  if (Capacitor.isNativePlatform()) {
    const { target } = await DiscordShare.share(options)
    return target
  }
  const files = options.image ? [pngFile(options.image, options.fileName ?? 'image.png')] : []
  if (navigator.share && (!files.length || navigator.canShare?.({ files }))) {
    try {
      await navigator.share({ text: options.text, ...(files.length ? { files } : {}) })
    } catch (error) {
      // Closed without sharing: nothing went wrong.
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    }
    return 'system'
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
