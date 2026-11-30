import type { ReactNode } from 'react'
import { ChatIcon } from '@/components/ui/icons'
import { TextAreaField } from '@/components/ui/TextAreaField'
import { DEFAULT_RECAP_MESSAGE, type Settings } from './settings'
import { SettingsSection } from './SettingsSection'

interface Props {
  draft: Settings
  onChange: (patch: Partial<Settings>) => void
  /** The recap's message as it will read. */
  preview: ReactNode
}

/** The bike recap's message, with its preview. */
export function DiscordSection({ draft, onChange, preview }: Props) {
  return (
    <SettingsSection title="Discord" icon={<ChatIcon className="size-5" />}>
      <TextAreaField
        label="Message du récap vélo"
        placeholder={DEFAULT_RECAP_MESSAGE}
        value={draft.recapMessage}
        onChange={(recapMessage) => onChange({ recapMessage })}
      />
      {preview}
    </SettingsSection>
  )
}
