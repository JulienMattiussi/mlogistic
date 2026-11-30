/** Compares names as people type them: case, accents and spaces aside. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** « lundi » → « Lundi ». */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
