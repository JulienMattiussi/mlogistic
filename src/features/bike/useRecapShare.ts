import { useState } from 'react'
import { useAuth } from '@/features/auth'
import { useSettings } from '@/features/settings'
import { shareToDiscord } from '@/lib/discord'
import { messageOf } from '@/lib/errors'
import { spreadsheetIdOf } from '@/lib/google/spreadsheetId'
import { readRecap } from './bikeApi'
import { historyTitle } from './history'
import { recapText } from './recap'
import { recapImage } from './recapImage'

/**
 * A closed month shared to Discord: its Historique read, drawn as an image,
 * handed to Discord with the message from the settings.
 */
export function useRecapShare() {
  const { state: auth, getToken } = useAuth()
  const settings = useSettings()
  const [sharing, setSharing] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)
  /** Said once shared, when the user has something left to do (in a browser). */
  const [shareNotice, setShareNotice] = useState<string | null>(null)

  const share = async (of: { year: number; month: number }) => {
    const spreadsheetId = spreadsheetIdOf(settings.bikeSheetUrl)
    if (!spreadsheetId) return
    setSharing(true)
    setShareError(null)
    setShareNotice(null)
    try {
      const recap = await readRecap(await getToken(), spreadsheetId, of)
      const name = settings.presenceName || (auth.status === 'signedIn' ? auth.user.name : '')
      const target = await shareToDiscord({
        text: recapText(settings.recapMessage, recap, name),
        image: recapImage(recap, name),
        fileName: `${historyTitle(of.year, of.month)}.png`,
      })
      if (target === 'download') {
        setShareNotice('Image téléchargée et message copié : à coller dans Discord.')
      }
    } catch (error) {
      setShareError(`Partage impossible : ${messageOf(error)}`)
    } finally {
      setSharing(false)
    }
  }

  return { share, sharing, shareError, shareNotice }
}
