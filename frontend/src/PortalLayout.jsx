import { useEffect, useState } from 'react'
import './DashboardPage.css'

const developerNavigationGroups = [
  { title: 'Messaging', items: ['Templates', 'Bulk SMS'] },
  { title: 'Billing', items: ['Credits', 'Top ups'] },
  { title: 'Monitoring', items: ['OTP Logs', 'SMS Logs', 'Activity'] },
]

const developerResources = ['Documentation', 'Code examples', 'Contact support']

export default function PortalLayout({ currentPage, children, admin = false }) {
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [account, setAccount] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadAccount() {
      try {
        const response = await fetch('/auth/account', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (response.ok) {
          const data = await response.json()
          if (!controller.signal.aborted) setAccount(data)
        }
      } catch {
        // Keep the account menu available if the identity request fails.
      }
    }

    loadAccount()
    return () => controller.abort()
  }, [])

  const initials = account?.name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0]).join('').toUpperCase() || 'OG'

  async function logOut() {
    if (!window.confirm('Are you sure you want to log out?')) return

    setLoggingOut(true)
    setLogoutError('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })
      if (!csrf.ok) throw new Error()
      const { token } = await csrf.json()
      const response = await fetch('/auth/logout', {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-CSRF-TOKEN': token },
      })
      if (!response.ok && response.status !== 401) throw new Error()
      window.location.replace('/login')
    } catch {
      setLogoutError('Could not log out. Try again.')
      setLoggingOut(false)
    }
  }

  const dashboardPath = admin ? '/admin/dashboard' : '/dashboard'

  return (
    <div className="otp-dashboard">
      <aside className="otp-dashboard-sidebar">
        <a className="otp-dashboard-brand" href={dashboardPath}>
          <span aria-hidden="true">OG</span> OTPGuard
        </a>
        <nav className="otp-dashboard-nav-group" aria-label={admin ? 'Admin portal' : 'Developer portal'}>
          <h2>Overview</h2>
          <ul>
            <li>
              <a href={dashboardPath} aria-current={currentPage === 'dashboard' ? 'page' : undefined}>
                Dashboard
              </a>
            </li>
            {!admin && (
              <li>
                <a href="/applications" aria-current={currentPage === 'applications' ? 'page' : undefined}>
                  Applications
                </a>
              </li>
            )}
          </ul>
          {!admin && developerNavigationGroups.map(({ title, items }) => (
            <div key={title} className="otp-dashboard-nav-section">
              <h2>{title}</h2>
              <ul>
                {items.map((item) => (
  <li key={item}>
    {item === 'OTP Logs' ? (
      <a
        href="/otp-logs"
        aria-current={currentPage === 'otp-logs' ? 'page' : undefined}
      >
        OTP Logs
      </a>
    ) : (
      <span
        className="otp-dashboard-nav-placeholder"
        role="link"
        aria-disabled="true"
      >
        {item}
      </span>
    )}
  </li>
))}
              </ul>
            </div>
          ))}
        </nav>
        {!admin && (
          <nav className="otp-dashboard-nav-group otp-dashboard-resources" aria-label="Resources">
            <ul>
              {developerResources.map((item) => (
                <li key={item}><span className="otp-dashboard-nav-placeholder" role="link" aria-disabled="true">{item}</span></li>
              ))}
            </ul>
          </nav>
        )}
        <details className="otp-dashboard-account">
          <summary>
            <span className="otp-dashboard-avatar" aria-hidden="true">{initials}</span>
            <span className="otp-dashboard-account-name">{account?.name || 'Account'}</span>
            <span className="otp-dashboard-account-chevron" aria-hidden="true" />
          </summary>
          <div className="otp-dashboard-account-panel">
            {account && (
              <div className="otp-dashboard-account-identity">
                <strong>{account.name}</strong>
                <span>{account.email}</span>
              </div>
            )}
            <button className="otp-dashboard-logout" type="button" onClick={logOut} disabled={loggingOut}>
              {loggingOut ? 'Logging out…' : 'Log out'}
            </button>
            {logoutError && <p role="alert">{logoutError}</p>}
          </div>
        </details>
      </aside>
      <main className="otp-dashboard-content">{children}</main>
    </div>
  )
}
