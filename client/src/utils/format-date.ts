// "2026-12-03" -> "03/12/2026". Works on the text only, so the time zone cannot shift the day.
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  if (!year || !month || !day) return isoDate
  return `${day}/${month}/${year}`
}
