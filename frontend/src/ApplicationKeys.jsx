import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'
import { formatKeyDate } from './formatKeyDate.js'

// Reusable copy button
export function CopyButton({ value, label = 'Copy' }) {
  const [result, setResult] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setResult('Copied!')
    } catch {
      setResult('Copy failed')
    }
  }

  return (
    <button
      type="button"
      className="otp-manage-copy"
      onClick={copy}
      aria-label={result || label}
      title={result || label}
    >
      <svg
  width="16"
  height="16"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="1.7"
  strokeLinecap="round"
  strokeLinejoin="round"
  aria-hidden="true"
>
  <rect x="8" y="8" width="13" height="13" rx="2" />

  <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />

  {result === 'Copied!' && (
    <path d="m11 14 2.5 2.5L18 12" />
  )}

  {result === 'Copy failed' && (
    <>
      <path d="M14.5 11v4" />
      <circle cx="14.5" cy="18" r=".5" />
    </>
  )}
</svg>

      <span className="sr-only" aria-live="polite">
        {result}
      </span>
    </button>
  )
}

export default function ApplicationKeys({
  applicationId,
  keys,
  setKeys,
}) {
  const endpoint = `/auth/applications/${applicationId}/keys`

  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [revoking, setRevoking] = useState(null)
  const [secret, setSecret] = useState('')

  // Retrieve API keys
  useEffect(() => {
    const controller = new AbortController()

    async function loadKeys() {
      try {
        const response = await fetch(endpoint, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        if (response.status === 401) {
          return redirectToLogin()
        }

        if (!response.ok) throw new Error()

        setKeys(await response.json())
      } catch {
        if (!controller.signal.aborted) {
          setError(
            'Could not load API keys. Refresh to try again.'
          )
        }
      }
    }

    loadKeys()

    return () => controller.abort()
  }, [endpoint, setKeys])

  // Create an API key
  async function createKey(event) {
    event.preventDefault()

    if (creating || revoking !== null) return

    const form = event.currentTarget
    const name = new FormData(form).get('name')

    setCreating(true)
    setError('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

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

      if (!response.ok) {
        throw new Error(
          data.errors?.name?.[0] || data.message
        )
      }

      const { secret: newSecret, ...key } = data

      setKeys(previous => [key, ...previous])
      setSecret(newSecret)

      form.reset()
    } catch (failure) {
      setError(
        failure.message ||
        'Could not create the API key. Try again.'
      )
    } finally {
      setCreating(false)
    }
  }

  // Revoke an API key
  async function revokeKey(id, name) {
    if (revoking !== null || creating || secret) return

    if (
      !window.confirm(
        `Are you sure you want to revoke ${
          name || 'this API key'
        }? This action cannot be undone.`
      )
    ) return

    setRevoking(id)
    setError('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

      if (!csrf.ok) throw new Error()

      const { token } = await csrf.json()

      const response = await fetch(`${endpoint}/${id}`, {
        method: 'DELETE',
        headers: {
          Accept: 'application/json',
          'X-CSRF-TOKEN': token,
        },
      })

      if (response.status === 401) {
        redirectToLogin()
        return
      }

      if (!response.ok) throw new Error()

      setKeys(previous =>
        previous.map(key =>
          key.id === id
            ? {
                ...key,
                revoked_at: new Date().toISOString(),
              }
            : key
        )
      )
    } catch {
      setError(
        'Could not revoke the API key. Refresh the page and try again.'
      )
    } finally {
      setRevoking(null)
    }
  }

  // Calculate active API keys
  const activeCount =
    keys?.filter(key => !key.revoked_at).length ?? 0

  return (
    <section
      className="otp-key-workspace"
      aria-label="API key management"
    >
      {error && (
        <p className="otp-manage-error" role="alert">
          {error}
        </p>
      )}

      {keys && (
        <>
          {/* Create API key section */}
          <section className="otp-key-create">
            <div className="otp-key-create-heading">
             <h2>Your keys</h2>

              <p className="otp-key-count">
                {activeCount} active · {keys.length} total
              </p>

            </div>

            {secret ? (
              /* One-time API key display */
              <div className="otp-key-secret" role="status">
                <strong>API key created successfully</strong>

                <p>
                  Copy and store your key securely.
                  You won't be able to view it again.
                </p>

                <div className="otp-key-secret-value">
                  <input
                    aria-label="New API key"
                    value={secret}
                    readOnly
                    onFocus={event => event.target.select()}
                  />

                  <CopyButton
                    key={secret}
                    value={secret}
                    label="Copy key"
                  />
                </div>

                <button
                  className="otp-key-saved"
                  type="button"
                  onClick={() => setSecret('')}
                >
                 Done
                </button>
              </div>
            ) : (
              <form
                className="otp-key-create-form"
                onSubmit={createKey}
              >
                <label>
                    Key name
                    <span>Optional name to help identify this key later.</span>
                    <input
                      name="name"
                      maxLength={100}
                      placeholder="Enter a key name"
                    />
                  </label>

                <button
                  className="otp-key-primary"
                  disabled={creating || revoking !== null}
                >
                  {creating
                    ? 'Creating…'
                    : '+ Create API key'}
                </button>
              </form>
            )}
          </section>

          {/* API key listing section */}
          <section className="otp-key-list-panel">

            {keys.length === 0 ? (
              <p className="otp-key-empty">
                No API keys yet. Create a key to connect
                your application.
              </p>
            ) : (
              <ul className="otp-key-list">
                {keys.map(({
                  id,
                  name,
                  prefix,
                  created_at,
                  last_used_at,
                  revoked_at,
                }) => (
                  <li
                    key={id}
                    className={`otp-key-item ${
                      revoked_at ? 'is-revoked' : ''
                    }`}
                  >
                    {/* Key name and status */}
                    <div className="otp-key-identity">
                      <div className="otp-key-name">
                        <strong>
                          {name || 'Unnamed key'}
                        </strong>

                        <span
                          className={`otp-api-key-status ${
                            revoked_at ? 'revoked' : 'active'
                          }`}
                        >
                          {revoked_at ? 'Revoked' : 'Active'}
                        </span>
                      </div>

                      <code>{prefix}…</code>
                    </div>

                    {/* Key information */}
                    <dl className="otp-key-dates">
                      <div>
                        <dt>Created</dt>
                        <dd>
                          {formatKeyDate(created_at)}
                        </dd>
                      </div>

                      <div>
                        <dt>Last used</dt>
                        <dd>
                          {formatKeyDate(
                            last_used_at,
                            'Never'
                          )}
                        </dd>
                      </div>
                    </dl>

                    {/* Revoke button */}
                    <div className="otp-key-row-action">
                      {revoked_at ? (
                        <span aria-label="Key revoked">
                          —
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="otp-key-danger"
                          disabled={
                            revoking !== null ||
                            creating ||
                            Boolean(secret)
                          }
                          onClick={() => revokeKey(id, name)}
                        >
                          {revoking === id
                            ? 'Revoking…'
                            : 'Revoke'}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="otp-key-security-note">
            Keep API keys out of client-side code
            and version control.
          </p>
        </>
      )}

      {!keys && !error && (
        <p role="status">Loading API keys…</p>
      )}
    </section>
  )
}