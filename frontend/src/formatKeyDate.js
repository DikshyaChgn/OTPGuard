export function formatKeyDate(value, fallback = '—') {
  if (!value) return fallback

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? fallback
    : new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date)
}