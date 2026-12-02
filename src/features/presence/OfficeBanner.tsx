import { Button } from '@/components/ui/Button'
import { BuildingIcon } from '@/components/ui/icons'
import type { DayValue } from './codes'
import { useIgnoredSuggestions } from './ignoredSuggestions'
import type { OfficeSuggestion } from './officeSuggestion'

const HALF = { morning: 'ce matin', afternoon: 'cet après-midi' } as const

interface Props {
  suggestion: OfficeSuggestion
  onAccept: (value: DayValue) => void
  disabled: boolean
}

/** Today's suggestion from the office network, above the day picker. */
export function OfficeBanner({ suggestion, onAccept, disabled }: Props) {
  const [isIgnored, ignore] = useIgnoredSuggestions()
  if (!suggestion || isIgnored(suggestion)) return null

  const box =
    'flex flex-col items-center gap-2 rounded-xl border border-code-p-ink/60 p-3 text-center'
  if (suggestion.kind === 'half') {
    return (
      <p className={box}>
        {suggestion.half === 'afternoon'
          ? 'Au bureau cet après-midi : choisis ton matin.'
          : 'Au bureau ce matin : choisis ton après-midi.'}
      </p>
    )
  }
  const accept =
    suggestion.kind === 'day'
      ? { text: 'Ton téléphone est sur le réseau du bureau.', action: 'Je suis au bureau' }
      : suggestion.to === 'P'
        ? {
            text: `Ton téléphone était au bureau ${HALF[suggestion.half]}.`,
            action: `Présentiel ${HALF[suggestion.half]}`,
          }
        : {
            text: 'Pas vu au bureau cet après-midi.',
            action: 'Télétravail cet après-midi',
          }
  return (
    <div className={box}>
      <p>{accept.text}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="primary"
          disabled={disabled}
          onClick={() =>
            onAccept(suggestion.kind === 'day' ? { kind: 'full', code: 'P' } : suggestion.value)
          }
        >
          <BuildingIcon />
          {accept.action}
        </Button>
        {suggestion.kind === 'change' && (
          <Button size="sm" disabled={disabled} onClick={() => ignore(suggestion)}>
            Ignorer
          </Button>
        )}
      </div>
    </div>
  )
}
