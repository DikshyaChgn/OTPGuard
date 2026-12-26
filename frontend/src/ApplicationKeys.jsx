import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'

export default function ApplicationKeys({ applicationId, keys, setKeys }) {
  const endpoint = `/auth/applications/${applicationId}/keys`
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [revoking, setRevoking] = useState(null)
  const [secret, setSecret] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function loadKeys() {
      try {
        const response = await fetch(endpoint, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error()
        setKeys(await response.json())
      } catch {
        if (!controller.signal.aborted) setError('Could not load API keys. Refresh to try again.')
      }
    }
    loadKeys()
    return () => controller.abort()
  }, [endpoint, setKeys])

  async function createKey(event) {
    event.preventDefault()
    if (creating || revoking !== null) return
    const form = event.currentTarget
    const name = new FormData(form).get('name')
    setCreating(true)
    setError('')

    try {
      const csrf = await fetch('/auth/csrf-token', { headers: { Accept: 'application/json' } })
      if (!csrf.ok) throw new Error()
      const { token } = await csrf.json()
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        body: JSON.stringify({ name }),
      })
      if (response.status === 401) {
        redirectToLogin()
        return
      }
      const data = await response.json()
      if (!response.ok) throw new Error(data.errors?.name?.[0] || data.message)
      const { secret: newSecret, ...key } = data
      setKeys((previous) => [key, ...previous])
      setSecret(newSecret)
      form.reset()
    } catch (failure) {
      setError(failure.message || 'Could not create the API key. Try again.')
    } finally {
      setCreating(false)
    }
  }

  async function revokeKey(id, name) {
    if (revoking !== null || creating || secret) return
   if (!window.confirm(
  `Are you sure you want to revoke ${name || 'this API key'}? This action cannot be undone.`
)) return

    setRevoking(id)
    setError('')
    try {
      const csrf = await fetch('/auth/csrf-token', { headers: { Accept: 'application/json' } })
      if (!csrf.ok) throw new Error()
      const { token } = await csrf.json()

      const response = await fetch(`${endpoint}/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json', 'X-CSRF-TOKEN': token },
      })
      if (response.status === 401) {
        redirectToLogin()
        return
      }
      if (!response.ok) throw new Error()
      setKeys(previous =>
  previous.map(key =>
    key.id === id
      ? { ...key, revoked_at: new Date().toISOString() }
      : key
  )
)
    } catch {
      setError('Could not revoke the API key. Refresh the page and try again.')
    } finally {
      setRevoking(null)
    }
  }

  return (
    <section className="otp-dashboard-panel" aria-labelledby="application-keys">
      <h2 id="application-keys">API keys</h2>
      {error && <p role="alert">{error}</p>}
      {keys && (
        <>
          {secret ? (
            <div className="mt-4 grid gap-2">
              <label htmlFor="new-api-key">Save this key now. It’s shown only once.</label>
              <input id="new-api-key" className="rounded border px-3 py-2 font-mono" value={secret} readOnly />
              <button type="button" onClick={() => setSecret('')}>Done</button>
            </div>
          ) : (
            <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={createKey}>
              <label className="grid gap-1">
                Key name (optional)
                <input className="rounded border px-3 py-2" name="name" maxLength={100} />
              </label>
              <button className="otp-dashboard-action" disabled={creating || revoking !== null}>
                {creating ? 'Creating…' : 'Create API key'}
              </button>
            </form>
          )}
          {keys.length === 0 ? <p className="mt-4">No API keys yet.</p> : (
            <ul>
              {keys.map(({ id, name, prefix, revoked_at }) => (
  <li
    key={id}
    className={`otp-api-key-row ${revoked_at ? 'revoked' : ''}`}
  >
    <div>
      <span>{name || 'Unnamed key'}</span>

      <span
        className={`otp-api-key-status ${
          revoked_at ? 'revoked' : 'active'
        }`}
      >
        {revoked_at ? 'Revoked' : 'Active'}
      </span>

      <div className="otp-api-key-meta">
        <code>{prefix}…</code>
      </div>
    </div>

    {revoked_at ? (
      <span>—</span>
    ) : (
      <button
        type="button"
        className="otp-api-key-revoke"
        disabled={revoking !== null || creating || Boolean(secret)}
        onClick={() => revokeKey(id, name)}
      >
        {revoking === id ? 'Revoking…' : 'Revoke'}
      </button>
    )}
  </li>
))}
            </ul>
          )}
        </>
      )}
      {!keys && !error && <p role="status">Loading API keys…</p>}
    </section>
  )
}
