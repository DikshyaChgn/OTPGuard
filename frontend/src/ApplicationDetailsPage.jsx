import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useRef, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'
import ApplicationKeys, { CopyButton } from './ApplicationKeys.jsx'
import { formatKeyDate } from './formatKeyDate.js'

import './ApplicationManagement.css'

function ApplicationSettings({ app, onChange }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef(null)
  const active = app.status === 'active'

  async function save(changes) {
    if (saving) return

    setSaving(true)
    setError('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

      if (!csrf.ok) throw new Error()

      const { token } = await csrf.json()

      const response = await fetch(
        `/auth/applications/${app.id}`,
        {
          method: 'PATCH',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': token,
          },
          body: JSON.stringify(changes),
        }
      )

      if (response.status === 401) return redirectToLogin()

      const data = await response.json()

      if (!response.ok) {
        setError(data.message || 'Could not save application settings.')
        return
      }

      onChange(data)
      setEditing(false)
    } catch {
      setError('Could not save application settings. Refresh and try again.')
    } finally {
      setSaving(false)
    }
  }

  function submit(event) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    save({
      name: form.get('name').trim(),
      description: form.get('description').trim(),
    })
  }

  return (
    <section
      className="otp-dashboard-panel otp-settings mt-4"
      aria-labelledby="settings-title"
    >
      <h2 id="settings-title">Application settings</h2>

      <dl className="grid gap-4 sm:grid-cols-3">
        <div>
          <dt>Application name</dt>
          <dd>{app.name}</dd>
        </div>

        <div>
          <dt>Environment</dt>
          <dd className="capitalize">{app.environment}</dd>
        </div>

        <div>
          <dt>Status</dt>
          <dd aria-live="polite">
            {active ? 'Active' : 'Disabled'}
          </dd>
        </div>
      </dl>

      {!active && (
        <p>
          API requests are blocked until you enable this application.
        </p>
      )}

      {editing ? (
        <form className="grid gap-4" onSubmit={submit}>
          <label>
            Application name
            <input
              name="name"
              defaultValue={app.name}
              required
              maxLength={255}
            />
          </label>

          <label>
            Description (optional)
            <textarea
              name="description"
              defaultValue={app.description ?? ''}
              maxLength={1000}
              rows={3}
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button disabled={saving}>
              Save changes
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setEditing(false)
                setError('')
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          {app.description && <p>{app.description}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              disabled={saving}
              onClick={() => {
                setError('')
                setEditing(true)
              }}
            >
              Edit application
            </button>

            <button
              disabled={saving}
              className={active ? 'danger' : 'enable'}
              onClick={() =>
                active
                  ? dialog.current.showModal()
                  : save({ status: 'active' })
              }
            >
              {active ? 'Disable application' : 'Enable application'}
            </button>
          </div>
        </>
      )}

      {error && <p role="alert">{error}</p>}

      <dialog
        ref={dialog}
        aria-labelledby="disable-title"
        aria-describedby="disable-description"
      >
        <h2 id="disable-title">
          Disable application?
        </h2>

        <p id="disable-description">
          All API requests using keys for {app.name} will be blocked.
          Existing keys and logs will be preserved.
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={() => dialog.current.close()}>
            Cancel
          </button>

          <button
            className="danger"
            onClick={() => {
              dialog.current.close()
              save({ status: 'inactive' })
            }}
          >
            Disable application
          </button>
        </div>
      </dialog>
    </section>
  )
}

export default function ApplicationDetailsPage({ id }) {
  const [tab, setTab] = useState('keys')
  const [keys, setKeys] = useState(null)
  const [application, setApplication] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadApplication() {
      try {
        const response = await fetch(
          `/auth/applications/${id}`,
          {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          }
        )

        if (response.status === 401) {
          redirectToLogin()
        }

        if (response.status === 404) {
          setError('Application not found.')
          return
        }

        if (!response.ok) throw new Error()

        setApplication(await response.json())
      } catch {
        if (!controller.signal.aborted) {
          setError(
            'Could not load the application. Refresh to try again.'
          )
        }
      }
    }

    loadApplication()

    return () => controller.abort()
  }, [id])

  return (
    <PortalLayout currentPage="applications">
      <div className="otp-manage-page">
        {/* Breadcrumb navigation */}
        <nav className="otp-manage-breadcrumb" aria-label="Breadcrumb">
          <a href="/dashboard">Dashboard</a>

          <span aria-hidden="true">/</span>

          <a href="/applications">Applications</a>

          <span aria-hidden="true">/</span>

          <span aria-current="page">
            {application?.name ?? 'Application details'}
          </span>
        </nav>

        {/* Application heading */}
        <header className="otp-manage-heading">
          <div>
            <h1>
              {application?.name ?? 'Application details'}
            </h1>

            <p>
              {application?.description ||
                'Manage this application and its API credentials.'}
            </p>
          </div>

          {application && (
            <div className="otp-manage-badges">
              <span className="otp-manage-environment">
                {application.environment}
              </span>

              <span
                className={`otp-manage-status ${
                  application.status === 'active'
                    ? 'is-active'
                    : 'is-inactive'
                }`}
              >
                {application.status === 'active'
                  ? 'Active'
                  : 'Disabled'}
              </span>
            </div>
          )}
        </header>

        {error && <p role="alert">{error}</p>}

        {!application && !error && (
          <p role="status">Loading application…</p>
        )}

        {application && (
          <>
            {/* Application information */}
            <dl className="otp-manage-summary">
              <div>
                <dt>Application ID</dt>

              <dd>

                <code>{application.id}</code>
              </dd>

              </div>

              <div>
                <dt>Created</dt>
                <dd>
                  {formatKeyDate(application.created_at)}
                </dd>
              </div>

              <div>
                <dt>Last used</dt>
                <dd>
                  {formatKeyDate(
                    application.last_used_at,
                    'Never'
                  )}
                </dd>
              </div>
            </dl>

            {/* API Keys and Settings tabs */}
            <div
              className="otp-manage-tabs"
              role="tablist"
              aria-label="Manage application"
            >
              {['keys', 'settings'].map(item => (
                <button
                  key={item}
                  id={item + '-tab'}
                  role="tab"
                  type="button"
                  aria-selected={tab === item}
                  aria-controls={item + '-panel'}
                  tabIndex={tab === item ? 0 : -1}
                  onClick={() => setTab(item)}
                  onKeyDown={event => {
                    if (
                      !['ArrowLeft', 'ArrowRight', 'Home', 'End']
                        .includes(event.key)
                    ) return

                    event.preventDefault()

                    const next =
                      event.key === 'Home'
                        ? 'keys'
                        : event.key === 'End'
                          ? 'settings'
                          : item === 'keys'
                            ? 'settings'
                            : 'keys'

                    setTab(next)

                    document
                      .getElementById(next + '-tab')
                      .focus()
                  }}
                >
                  {item === 'keys' ? (
                    <>
                      API keys

                      <span>
                        {keys === null
                          ? '–'
                          : keys.filter(
                              key => !key.revoked_at
                            ).length}
                      </span>
                    </>
                  ) : (
                    'Settings'
                  )}
                </button>
              ))}
            </div>

            {/* API key management */}
            <div
              role="tabpanel"
              id="keys-panel"
              aria-labelledby="keys-tab"
              hidden={tab !== 'keys'}
            >
              <ApplicationKeys
                key={id}
                applicationId={id}
                keys={keys}
                setKeys={setKeys}
              />
            </div>

            {/* Application settings */}
            <div
              role="tabpanel"
              id="settings-panel"
              aria-labelledby="settings-tab"
              hidden={tab !== 'settings'}
            >
              <ApplicationSettings
                app={application}
                onChange={setApplication}
              />
            </div>
          </>
        )}
      </div>
    </PortalLayout>
  )
}