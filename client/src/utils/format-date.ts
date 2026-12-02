const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

// "2026-12-03" -> "03/12/2026". Works on the text only, so the time zone cannot shift the day.
// Anything that is not exactly YYYY-MM-DD is returned unchanged.
export function formatDate(isoDate: string): string {
  const match = ISO_DATE.exec(isoDate)
  if (!match) return isoDate
  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}
