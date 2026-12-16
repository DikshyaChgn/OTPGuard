import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'

export default function DashboardPage() {
  const [applications, setApplications] = useState(null)
  const [error, setError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadApplications() {
      try {
        const response = await fetch('/auth/applications', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (response.status === 401) {
          redirectToLogin()
          return
        }
        if (!response.ok) throw new Error()

        const data = await response.json()
        if (!controller.signal.aborted) setApplications(data)
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }

    loadApplications()
    return () => controller.abort()
  }, [loadAttempt])

  return (
    <PortalLayout currentPage="dashboard">
      <div className="otp-overview">
        <header className="otp-dashboard-intro otp-overview-intro">
          <div>
            <h1>Dashboard</h1>
            <p>Manage the applications that use your OTPGuard API keys.</p>
          </div>
          <a className="otp-dashboard-action" href="/applications/create">
            <span aria-hidden="true">+</span> Create application
          </a>
        </header>

        <section className="otp-dashboard-panel otp-overview-applications" aria-labelledby="recent-applications">
          <header className="otp-applications-header">
            <div>
              <h2 id="recent-applications">Your applications</h2>
              {applications && (
                <p>{applications.length} {applications.length === 1 ? 'application' : 'applications'} in your account</p>
              )}
            </div>
            {applications?.length > 0 && (
              <a className="otp-application-secondary" href="/applications">View all applications</a>
            )}
          </header>
          {error && (
            <div className="otp-overview-empty">
              <p role="alert">Couldn't load your applications.</p>
              <button type="button" onClick={() => {
                setError(false)
                setLoadAttempt((attempt) => attempt + 1)
              }}>Try again</button>
            </div>
          )}
          {!error && applications === null && (
            <p className="otp-overview-empty" role="status">Loading applications…</p>
          )}
          {applications?.length === 0 && (
            <div className="otp-overview-empty">
              <h3>No applications yet</h3>
              <p>Create an application to generate its API key.</p>
            </div>
          )}
          {applications?.length > 0 && (
            <ul className="otp-overview-list">
              {applications.slice(0, 5).map(({ id, name, created_at }) => (
                <li key={id}>
                  <a href={`/applications/${id}`}>
                    <span className="otp-overview-app-icon" aria-hidden="true">
                      {Array.from(name.trim())[0]?.toUpperCase() || '#'}
                    </span>
                    <span className="otp-overview-app-information">
                      <strong>{name}</strong>
                      <span>Created <time dateTime={created_at}>{new Date(created_at).toLocaleDateString()}</time></span>
                    </span>
                    <span className="otp-overview-app-arrow" aria-hidden="true">→</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalLayout>
  )
}
