import { THEMES, type Theme } from '@/lib/theme'
import { ThemeIcon } from '@/components/ui/icons'
import { Field } from '@/components/ui/Field'
import { SettingsSection } from './SettingsSection'

const LABELS: Record<Theme, string> = {
  system: 'Comme le téléphone',
  light: 'Clair',
  dark: 'Sombre',
}

interface Props {
  theme: Theme
  onChange: (theme: Theme) => void
}

export function DisplaySection({ theme, onChange }: Props) {
  return (
    <SettingsSection title="Affichage" icon={<ThemeIcon className="size-5" />}>
      <Field label="Thème">
        {(control) => (
          <select
            {...control}
            value={theme}
            onChange={(event) => onChange(event.target.value as Theme)}
          >
            {THEMES.map((value) => (
              <option key={value} value={value}>
                {LABELS[value]}
              </option>
            ))}
          </select>
        )}
      </Field>
    </SettingsSection>
  )
}
