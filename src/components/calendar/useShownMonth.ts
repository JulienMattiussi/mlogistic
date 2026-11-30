import { useState } from 'react'

export interface ShownMonth {
  year: number
  /** 0 for January. */
  month: number
}

/** The month on screen, moved by the arrows, with the side it slides in from. */
export function useShownMonth() {
  const now = new Date()
  const [shown, setShown] = useState<ShownMonth>({ year: now.getFullYear(), month: now.getMonth() })
  const [slide, setSlide] = useState<'next' | 'prev' | null>(null)
  const go = (by: number) => {
    const date = new Date(shown.year, shown.month + by, 1)
    setShown({ year: date.getFullYear(), month: date.getMonth() })
    setSlide(by > 0 ? 'next' : 'prev')
  }
  return { shown, slide, go }
}
