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
          window.location.replace('/login')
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
        <header className="otp-applications-header">
          <div>
            <h1>Dashboard</h1>
            <p>Track applications, messaging, and credits.</p>
          </div>
          <a className="otp-dashboard-action" href="/applications/create">Create application</a>
        </header>

        <section className="otp-dashboard-panel otp-overview-credits" aria-labelledby="credit-balance">
          <h2 id="credit-balance">Available credits</h2>
          <p className="otp-overview-balance" aria-label="Balance unavailable">—</p>
          <p>Credit balances and top-ups will appear when billing is connected.</p>
        </section>

        <dl className="otp-dashboard-metrics otp-overview-metrics" aria-label="Account overview">
          <div><dt>Applications</dt><dd>{applications?.length ?? '—'}</dd></div>
          <div><dt>OTP today</dt><dd aria-label="Unavailable">—</dd></div>
          <div><dt>SMS today</dt><dd aria-label="Unavailable">—</dd></div>
          <div><dt>Credits used today</dt><dd aria-label="Unavailable">—</dd></div>
        </dl>

        <div className="otp-overview-columns otp-overview-trends">
          <section className="otp-dashboard-panel">
            <h2>Usage trends</h2>
            <p>OTP and SMS delivery over the last 7 days</p>
            <div className="otp-overview-empty">Messaging metrics are unavailable.</div>
          </section>
          <section className="otp-dashboard-panel">
            <h2>Credit usage</h2>
            <p>Daily credit usage over the last 7 days</p>
            <div className="otp-overview-empty">Credit usage is unavailable.</div>
          </section>
        </div>

        <section className="otp-dashboard-panel">
          <h2>Quick actions</h2>
          <div className="otp-overview-actions">
            <a href="/applications/create">Create an application <span aria-hidden="true">→</span></a>
            <a href="/applications">Manage applications <span aria-hidden="true">→</span></a>
          </div>
        </section>

        <div className="otp-overview-columns">
          <section className="otp-dashboard-panel">
            <h2>Recent transactions</h2>
            <p>Transaction history is unavailable.</p>
          </section>
          <section className="otp-dashboard-panel">
            <h2>Recent OTP activity</h2>
            <p>OTP activity is unavailable.</p>
          </section>
        </div>

        <section className="otp-dashboard-panel" aria-labelledby="recent-applications">
          <header className="otp-applications-header">
            <h2 id="recent-applications">Your applications</h2>
            <a className="otp-application-secondary" href="/applications">View all applications</a>
          </header>
          {error && (
            <div>
              <p role="alert">Couldn't load your applications.</p>
              <button type="button" onClick={() => {
                setError(false)
                setLoadAttempt((attempt) => attempt + 1)
              }}>Try again</button>
            </div>
          )}
          {!error && applications === null && <p role="status">Loading applications…</p>}
          {applications?.length === 0 && (
            <p>No applications yet. <a href="/applications/create">Create your first application</a>.</p>
          )}
          {applications?.length > 0 && (
            <ul>
              {applications.slice(0, 5).map((application) => (
                <li key={application.id}>
                  <a className="otp-application-secondary" href={`/applications/${application.id}`}>{application.name}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalLayout>
  )
}
