import type { CheckReport } from './checks'

/** What the app fixed in the new tab, and what it leaves to a look. */
export function CheckList({ report }: { report: CheckReport }) {
  if (report.repaired.length === 0 && report.warnings.length === 0) {
    return <p className="text-sm text-muted">Vérifié : rien à réparer.</p>
  }
  return (
    <ul aria-label="Vérifications" className="flex w-full flex-col gap-1 text-left text-sm">
      {report.repaired.map((text) => (
        <li key={text} className="text-code-p-ink">
          Réparé : {text}
        </li>
      ))}
      {report.warnings.map((text) => (
        <li key={text} className="text-code-d-ink">
          À vérifier : {text}
        </li>
      ))}
    </ul>
  )
}
