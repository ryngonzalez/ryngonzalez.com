const DAY = 24 * 60 * 60 * 1000

export function getAge(date: Date, now: Date) {
  let months =
    (now.getFullYear() - date.getFullYear()) * 12 +
    now.getMonth() -
    date.getMonth()
  if (now.getDate() < date.getDate()) {
    months -= 1
  }
  if (months >= 12) return `${Math.floor(months / 12)}y ago`
  if (months > 0) return `${months}mo ago`

  const days = Math.floor((now.getTime() - date.getTime()) / DAY)
  return days > 0 ? `${days}d ago` : "Today"
}
