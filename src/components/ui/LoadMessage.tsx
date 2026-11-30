import type { AsyncState } from '@/lib/useAsync'
import { paths } from '@/paths'
import { Button } from './Button'
import { GearIcon, ReloadIcon } from './icons'
import { LinkButton } from './LinkButton'
import { Spinner } from './Spinner'

/** Loading or error of some data: null once it is ready. A setup error leads to the settings. */
export function LoadMessage({
  state,
  onRetry,
}: {
  state: AsyncState<unknown>
  onRetry: () => void
}) {
  if (state.status === 'loading') {
    return (
      <p role="status" className="flex items-center gap-2 text-muted">
        <Spinner />
        Lecture du Sheet...
      </p>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 text-center">
        <p role="alert" className="text-danger">
          {state.message}
        </p>
        {state.setup ? (
          <LinkButton to={paths.settings} size="sm">
            <GearIcon className="size-[1.1em]" />
            Ouvrir les réglages
          </LinkButton>
        ) : (
          <Button size="sm" onClick={onRetry}>
            <ReloadIcon />
            Réessayer
          </Button>
        )}
      </div>
    )
  }
  return null
}
