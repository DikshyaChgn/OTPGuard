import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'

export default function ApplicationsPage() {
  const [applications, setApplications] = useState(null)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ query: '', from: '', to: '' })

  useEffect(() => {
    async function loadApplications() {
      try {
        const response = await fetch('/auth/applications', {
          headers: { Accept: 'application/json' },
        })

        if (response.status === 401) {
          redirectToLogin()
          return
        }

        if (!response.ok) throw new Error()
        setApplications(await response.json())
      } catch {
        setError('Could not load your applications. Refresh to try again.')
      }
    }

    loadApplications()
  }, [])

  const query = filters.query.trim().toLowerCase()
  const visibleApplications = applications?.filter(({ id, name, created_at }) => {
    const date = created_at?.slice(0, 10) ?? ''
    return (name.toLowerCase().includes(query) || String(id).includes(query))
      && (!filters.from || date >= filters.from)
      && (!filters.to || (date && date <= filters.to))
  })

  const hasFilters = Boolean(filters.query || filters.from || filters.to)

  return (
    <PortalLayout currentPage="applications">
      <div className="otp-overview">
        <header className="otp-applications-header">
          <div>
            <h1>Applications</h1>
            <p>Manage your OTP and SMS applications and their API keys.</p>
          </div>
          {applications && (
            <a className="otp-dashboard-action" href="/applications/create">Create application</a>
          )}
        </header>

        {error && <p role="alert">{error}</p>}
        {!error && applications === null && <p role="status">Loading applications…</p>}
        {applications && (
          <dl className="otp-dashboard-panel otp-applications-summary">
            <div><dt>Total apps</dt><dd>{applications.length}</dd></div>
            {hasFilters && <div><dt>Matching apps</dt><dd>{visibleApplications.length}</dd></div>}
          </dl>
        )}

        {applications?.length > 0 && (
          <section aria-labelledby="find-application">
            <h2 id="find-application">Find an application</h2>
            <div className="otp-application-filters">
              <label>Search
                <input type="search" placeholder="Name or ID"
                  value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} />
              </label>
              <label>Created from
                <input type="date" value={filters.from} max={filters.to || undefined}
                  onChange={(event) => setFilters({ ...filters, from: event.target.value })} />
              </label>
              <label>Created through
                <input type="date" value={filters.to} min={filters.from || undefined}
                  onChange={(event) => setFilters({ ...filters, to: event.target.value })} />
              </label>
              <button type="button" disabled={!hasFilters}
                onClick={() => setFilters({ query: '', from: '', to: '' })}>Clear filters</button>
            </div>
          </section>
        )}

        {applications?.length === 0 && (
          <section className="otp-dashboard-panel">
            <h2>No applications yet</h2>
            <p>Create an application to generate its API key.</p>
          </section>
        )}
        {applications?.length > 0 && visibleApplications.length === 0 && (
          <p role="status">No applications match your filters.</p>
        )}
        {visibleApplications?.length > 0 && (
          <ul className="otp-application-cards" aria-label="Applications list">
            {visibleApplications.map(({ id, name, created_at }) => (
              <li className="otp-dashboard-panel" key={id}>
                <h2>{name}</h2>
                <p>App #{id}</p>
                <dl>
                  <div>
                    <dt>Created</dt>
                    <dd><time dateTime={created_at}>{new Date(created_at).toLocaleDateString(undefined, {
                      year: 'numeric', month: 'short', day: 'numeric',
                    })}</time></dd>
                  </div>
                </dl>
                <a className="otp-application-card-action" href={`/applications/${id}`} aria-label={`Manage API keys for ${name}`}>
                  Manage API keys
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortalLayout>
  )
}
