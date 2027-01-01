import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useRef, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'
import ApplicationKeys, { CopyButton } from './ApplicationKeys.jsx'
import { formatKeyDate } from './formatKeyDate.js'

import './ApplicationManagement.css'

function ApplicationSettings({ app, onChange }) {
 const [saving, setSaving] = useState(false)
const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef(null)
  const pendingChanges = useRef(null)

  async function save(changes) {
    if (saving) return

   setSaving(true)
setSaved(false)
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
        setError(data.message || 'Could not save settings.')
        return
      }

     onChange(data)
setSaved(true)
    } catch {
      setError('Could not save settings. Try again.')
    } finally {
      setSaving(false)
    }
  }

  function submit(event) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    const changes = {
  name: form.get('name').trim(),
  description: form.get('description').trim(),
  environment: form.get('environment'),
  status: form.get('status'),
}

    if (!changes.name) {
      setError('Enter an application name.')
      return
    }

    if (app.status === 'active' && changes.status === 'inactive') {
      pendingChanges.current = changes
      dialog.current.showModal()
      return
    }

    save(changes)
  }

  return (
  <section>

    <form
      id="application-settings-form"
      className="otp-create-form otp-settings-form"
        onSubmit={submit}
onChange={() => setSaved(false)}
       key={JSON.stringify([
  app.id,
  app.name,
  app.description,
  app.environment,
  app.status
])}
      >
        <div className="otp-create-section-heading">
          <h2>Basic information</h2>
        </div>

        <label>
  <span>
    Application name <span className="otp-required">*</span>
  </span>

  <input
    name="name"
    defaultValue={app.name}
    maxLength={255}
    required
  />
</label>

<label>
  Description

  <textarea
    name="description"
    defaultValue={app.description ?? ''}
    maxLength={1000}
    rows={4}
  />
</label>

<fieldset className="otp-choice">
<legend>
  Environment <span aria-hidden="true">*</span>
</legend>

  <div>
    {['sandbox', 'production'].map(environment => (
      <label key={environment}>
        <input
          type="radio"
          name="environment"
          value={environment}
          defaultChecked={app.environment === environment}
        />
        <span className="capitalize">{environment}</span>
      </label>
    ))}
  </div>

  <small>
  Sandbox simulates OTP delivery using 123456. Production sends real SMS.
</small>

</fieldset>

<fieldset className="otp-choice">
  <legend>
    Status <span aria-hidden="true">*</span>
  </legend>

  <div>
    {['active', 'inactive'].map(status => (
      <label key={status}>
        <input
          type="radio"
          name="status"
          value={status}
          defaultChecked={app.status === status}
          required
        />
        <span>{status === 'active' ? 'Active' : 'Disabled'}</span>
      </label>
    ))}
  </div>

</fieldset>

        {error && <p role="alert">{error}</p>}

      </form>

      <footer className="otp-create-footer">
  <span>Changes apply after saving.</span>

  <div className="otp-create-actions">
  <span className="otp-settings-saved" role="status">
    {saved && '✓ Saved'}
  </span>

  <button
    type="submit"
    form="application-settings-form"
    disabled={saving}
  >
    {saving ? 'Saving...' : 'Save changes'}
  </button>
</div>
</footer>

      <div className="otp-settings">
        <dialog ref={dialog}>
          <h2>Disable application?</h2>

          <p>
            All API requests using this application's
            keys will be blocked.
          </p>

          <div className="flex justify-end gap-2">
            <button onClick={() => dialog.current.close()}>
              Cancel
            </button>

            <button
              className="danger"
              onClick={() => {
                dialog.current.close()
                save(pendingChanges.current)
              }}
            >
              Disable application
            </button>
          </div>
        </dialog>
      </div>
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