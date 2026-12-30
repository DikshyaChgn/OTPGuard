import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'
import './ApplicationManagement.css'

function openDatePicker(event) {
  if (event.detail && navigator.userActivation?.isActive !== false) {
    event.currentTarget.showPicker?.()
  }
}

const initialFilters = {
  query: '',
  status: '',
  environment: '',
  from: '',
  to: '',
}

const relativeTime = new Intl.RelativeTimeFormat('en')
const units = [
  ['year', 365 * 86400], ['month', 30 * 86400], ['week', 7 * 86400],
  ['day', 86400], ['hour', 3600], ['minute', 60],
]

function formatDate(value, now) {
  if (!value) return 'Never'
  const date = new Date(value)
  const seconds = (date.getTime() - now) / 1000
  const unit = units.find(([, size]) => Math.abs(seconds) >= size)
  const elapsed = unit ? relativeTime.format(Math.trunc(seconds / unit[1]), unit[0]) : 'Just now'
  const options = { timeZone: 'Asia/Kathmandu', month: 'short', day: '2-digit', year: 'numeric' }
  return (
    <time dateTime={date.toISOString()} title={date.toLocaleString('en-US', { timeZone: options.timeZone })}>
      {date.toLocaleDateString('en-US', options)}
      <small>{elapsed}</small>
    </time>
  )
}

function dateKey(value) {
  if (!value) return ''

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value))

  const get = type => parts.find(part => part.type === type)?.value

  return `${get('year')}-${get('month')}-${get('day')}`
}

export default function ApplicationsPage() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])

  const [applications, setApplications] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState(initialFilters)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let controller
    async function loadApplications() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      try {
        const response = await fetch('/auth/applications', {
          signal,
          headers: { Accept: 'application/json' },
        })

        if (response.status === 401) {
          return redirectToLogin()
        }

        if (response.status === 403) {
          return window.location.replace('/verify-email')
        }

        if (!response.ok) throw new Error()

        const data = await response.json()
        if (signal.aborted) return
        setNow(Date.now())
        setApplications(data)
        setError('')
      } catch {
        if (signal.aborted) return
        setError('Could not load your applications.')
      }
    }

    loadApplications()
    window.addEventListener('focus', loadApplications)
    return () => {
      controller?.abort()
      window.removeEventListener('focus', loadApplications)
    }
  }, [])

  
  // Delete an application
  async function deleteApplication(application) {
    if (busy) return

    if (!window.confirm(
      `Permanently delete ${application.name} and its API keys?`
    )) return

    setBusy(true)
    setError('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

      if (!csrf.ok) throw new Error()

      const { token } = await csrf.json()

      const response = await fetch(
        `/auth/applications/${application.id}`,
        {
          method: 'DELETE',
          headers: {
            Accept: 'application/json',
            'X-CSRF-TOKEN': token,
          },
        }
      )

      if (response.status === 401) return redirectToLogin()

      const data = await response.json()

      if (!response.ok) throw new Error(data.message)

      setApplications(previous =>
        previous.filter(app => app.id !== application.id)
      )
    } catch (error) {
      setError(error.message || 'Could not delete application.')
    } finally {
      setBusy(false)
    }
  }

  function updateFilter(name, value) {
    setFilters(previous => ({
      ...previous,
      [name]: value,
    }))
  }

  const query = filters.query.trim().toLowerCase()

  const visibleApplications = applications?.filter(app => {
    const date = dateKey(app.created_at)

    return (
      (
        app.name.toLowerCase().includes(query) ||
        String(app.id).includes(query) ||
        (app.description || '').toLowerCase().includes(query)
      ) &&
      (!filters.status || app.status === filters.status) &&
      (!filters.environment || app.environment === filters.environment) &&
      (!filters.from || date >= filters.from) &&
      (!filters.to || date <= filters.to)
    )
  })

  const totalApps = applications?.length ?? 0

  const activeApps = applications?.filter(
    app => app.status === 'active'
  ).length ?? 0

  const productionApps = applications?.filter(
    app => app.environment === 'production'
  ).length ?? 0

  const activeKeys = applications?.reduce(
    (total, app) => total + Number(app.active_api_keys_count || 0),
    0
  ) ?? 0

  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <PortalLayout currentPage="applications">
      <div className="otp-overview otp-management-page">
         
         <nav className="otp-manage-breadcrumb" aria-label="Breadcrumb">
          <a href="/dashboard">Dashboard</a>

          <span aria-hidden="true">/</span>

          <span aria-current="page">Applications</span>
        </nav>

        <header className="otp-applications-header">
          <div>
            <h1>Applications</h1>
            <p>Manage your OTP and SMS applications and their API keys.</p>
          </div>

          <a
            className="otp-dashboard-action"
            href="/applications/create"
          >
            Create application
          </a>
        </header>

        {error && <p role="alert">{error}</p>}

        {!error && applications === null && (
          <p role="status">Loading applications...</p>
        )}

        {/* Summary statistics */}
        {applications && (
          <dl className="otp-management-summary">
            <div>
              <dt>Total apps</dt>
              <dd>{totalApps}</dd>
            </div>

            <div>
              <dt>Active apps</dt>
              <dd>{activeApps}</dd>
            </div>

            <div>
              <dt>Active API keys</dt>
              <dd>{activeKeys}</dd>
            </div>

            <div>
              <dt>Production apps</dt>
              <dd>{productionApps}</dd>
            </div>
          </dl>
        )}

        {/* Filters */}
        {applications && (
          <section aria-labelledby="find-application">
            <h2 id="find-application">Find an application</h2>

            <div className="otp-management-filters">
              <input
                type="search"
                aria-label="Search applications"
                placeholder="Search by name, ID or description"
                value={filters.query}
                onChange={e => updateFilter('query', e.target.value)}
              />

              <select
                aria-label="Application status"
                value={filters.status}
                onChange={e => updateFilter('status', e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Disabled</option>
              </select>

              <select
                aria-label="Application environment"
                value={filters.environment}
                onChange={e => updateFilter('environment', e.target.value)}
              >
                <option value="">All environments</option>
                <option value="sandbox">Sandbox</option>
                <option value="production">Production</option>
              </select>

              <input
                type="date"
                onClick={openDatePicker}
                aria-label="Created from"
                value={filters.from}
                max={filters.to || undefined}
                onChange={e => updateFilter('from', e.target.value)}
              />

              <input
                type="date"
                onClick={openDatePicker}
                aria-label="Created through"
                value={filters.to}
                min={filters.from || undefined}
                onChange={e => updateFilter('to', e.target.value)}
              />

              <button
                disabled={!hasFilters}
                onClick={() => setFilters({ ...initialFilters })}
              >
                Clear filters
              </button>
            </div>
          </section>
        )}

        {/* Empty state */}
        {applications?.length === 0 && (
          <section className="otp-dashboard-panel">
            <h2>No applications yet</h2>
            <p>Create an application to generate its API key.</p>
          </section>
        )}

        {applications?.length > 0 &&
          visibleApplications.length === 0 && (
            <p role="status">No applications match your filters.</p>
          )}

        {/* Application cards */}
        {visibleApplications?.length > 0 && (
          <ul className="otp-application-cards">
            {visibleApplications.map(application => (
              <li
                key={application.id}
                className="otp-dashboard-panel otp-management-card"
              >
                <div className="otp-card-heading">
                  <div>
                    <h2>{application.name}</h2>
                        <p className="otp-management-app-id">
                        App ID: <span>{application.id}</span>
                      </p>
                    {application.description?.trim() && <p>{application.description}</p>}
                  </div>
                  <div className="otp-card-badges">
                    <span className={application.environment}>{application.environment}</span>
                    <span className={application.status}>
                      {application.status === 'inactive' ? 'Disabled' : 'Active'}
                    </span>
                  </div>
                </div>

                <dl className="otp-management-card-stats">
                  <div>
                    <dt>API keys</dt>
                    <dd>{application.api_keys_count}</dd>
                  </div>
                  <div>
                    <dt>Active</dt>
                    <dd>{application.active_api_keys_count}</dd>
                  </div>

                  <div>
                    <dt>Created</dt>
                    <dd>{formatDate(application.created_at, now)}</dd>
                  </div>

                  <div>
                    <dt>Last used</dt>
                    <dd>{formatDate(application.last_used_at, now)}</dd>
                  </div>
                </dl>

                <div className="otp-management-actions">
                  <a
                    className="otp-application-card-action"
                    href={`/applications/${application.id}`}
                  >
                    Manage
                  </a>

                 <button
  type="button"
  className="otp-management-delete"
  disabled={busy}
  onClick={() => deleteApplication(application)}
>
  Delete
</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortalLayout>
  )
}