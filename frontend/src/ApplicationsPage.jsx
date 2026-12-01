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
          window.location.replace('/login')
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

  return (
    <PortalLayout currentPage="applications">
      <header className="otp-applications-header">
        <div>
          <h1>Applications</h1>
          {applications && <p>{applications.length} total</p>}
        </div>
        {applications && (
          <a className="otp-dashboard-action" href="/applications/create">Create application</a>
        )}
      </header>

      {error && <p role="alert">{error}</p>}
      {!error && applications === null && <p role="status">Loading applications…</p>}
      {applications?.length > 0 && (
        <details className="otp-applications-filters mt-4">
          <summary>Search and filters{(filters.query || filters.from || filters.to) && ' (active)'}</summary>
          <div className="otp-application-filters">
            <label className="grid gap-1">Search
              <input className="rounded border px-3 py-2" type="search" placeholder="Name or ID"
                value={filters.query} onChange={(event) => setFilters({ ...filters, query: event.target.value })} />
            </label>
            <label className="grid gap-1">Created from
              <input className="rounded border px-3 py-2" type="date" value={filters.from} max={filters.to || undefined}
                onChange={(event) => setFilters({ ...filters, from: event.target.value })} />
            </label>
            <label className="grid gap-1">Created through
              <input className="rounded border px-3 py-2" type="date" value={filters.to} min={filters.from || undefined}
                onChange={(event) => setFilters({ ...filters, to: event.target.value })} />
            </label>
            <button className="otp-application-secondary" type="button"
              onClick={() => setFilters({ query: '', from: '', to: '' })}>Clear filters</button>
          </div>
        </details>
      )}

      {applications && (
        <section className="mt-6" aria-label="Applications list">
          {applications.length === 0 && (
            <p>No applications yet.</p>
          )}
          {applications.length > 0 && visibleApplications.length === 0 && <p>No applications match your filters.</p>}
          {visibleApplications.length > 0 && (
            <ul className="otp-application-list">
              {visibleApplications.map(({ id, name, created_at }) => (
                <li key={id}>
                  <div>
                    <h2>{name}</h2>
                    <p>App #{id} · Created <time dateTime={created_at}>{new Date(created_at).toLocaleDateString()}</time></p>
                  </div>
                  <a className="otp-application-secondary" href={`/applications/${id}`} aria-label={`Manage ${name}`}>
                    Manage
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </PortalLayout>
  )
}
