import { BikeIcon } from '@/components/ui/icons'
import { LoadMessage } from '@/components/ui/LoadMessage'
import { Screen } from '@/components/ui/Screen'
import { formatDay, localIsoDate } from '@/lib/dates'
import { capitalize } from '@/lib/text'
import { paths } from '@/paths'
import { BikeMonthEditor } from './BikeMonthEditor'
import { useBikeMonth } from './useBikeMonth'
import { useRecapShare } from './useRecapShare'

export function BikeScreen() {
  const { state, reload, save, close, busy, saveError, notice } = useBikeMonth()
  // Here, not in the editor: closing moves the editor to the next month, a new one.
  const recap = useRecapShare()
  const today = localIsoDate()
  return (
    <Screen
      title="Vélo"
      icon={<BikeIcon className="size-6" />}
      backTo={paths.home}
      actions={
        // Today, to tell at a glance which days are still to come.
        <time dateTime={today} className="text-sm text-muted">
          {capitalize(formatDay(today, { weekday: 'long', day: 'numeric', month: 'long' }))}
        </time>
      }
    >
      <LoadMessage state={state} onRetry={reload} />
      {state.status === 'ready' && (
        <BikeMonthEditor
          key={`${state.data.target.year}-${state.data.target.month}`}
          month={state.data}
          save={save}
          close={async (ridden) => {
            const closed = state.data.target
            if (await close(ridden)) await recap.share(closed)
          }}
          recap={recap}
          busy={busy}
          saveError={saveError}
          notice={notice}
        />
      )}
    </Screen>
  )
}
