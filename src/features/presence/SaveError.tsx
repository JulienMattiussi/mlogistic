import { Button } from '@/components/ui/Button'
import { ReloadIcon } from '@/components/ui/icons'

/** A failed write, with a way to read the sheet again (it may have changed under the user). */
export function SaveError({ message, onReload }: { message: string | null; onReload: () => void }) {
  if (!message) return null
  return (
    <div role="alert" className="flex flex-col items-center gap-2 text-center">
      <p className="text-sm text-danger">{message}</p>
      <Button size="sm" onClick={onReload}>
        <ReloadIcon />
        Recharger
      </Button>
    </div>
  )
}
