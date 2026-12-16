export function redirectToLogin() {
  const { pathname, search, hash } = window.location
  const next = pathname + search + hash

  window.location.replace(`/login?next=${encodeURIComponent(next)}`)
}
