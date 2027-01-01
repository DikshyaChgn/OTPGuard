import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'

export default function DashboardPage() {
  const [applications, setApplications] = useState(null)
  const [error, setError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [otpData, setOtpData] = useState(null)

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

  useEffect(() => {
  const controller = new AbortController()

  async function loadOtpActivity() {
    try {
      const response = await fetch('/auth/otp-logs', {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })

      if (response.status === 401) {
        redirectToLogin()
        return
      }

      if (!response.ok) throw new Error()

      const data = await response.json()

      if (!controller.signal.aborted) {
        setOtpData(data)
      }
    } catch {
      // OTP activity remains unavailable if the request fails.
    }
  }

  loadOtpActivity()

  return () => controller.abort()
}, [])

const hasApplication =
  applications === null ? null : applications.length > 0

const hasApiKey =
  applications === null
    ? null
    : applications.some(app => Number(app.active_api_keys_count) > 0)

const hasSentOtp =
  otpData === null
    ? null
    : Number(otpData.summary.sent) > 0 ||
      Number(otpData.summary.simulated) > 0

const completedSteps = [
  hasApplication,
  hasApiKey,
  hasSentOtp,
].filter(step => step === true).length

const progressAvailable =
  applications !== null && otpData !== null

  
  const weeklyActivity = otpData?.weekly_activity ?? []

const weeklyTotal = weeklyActivity.reduce(
  (total, day) => total + day.sent,
  0
)

const maxDailySent = Math.max(
  1,
  ...weeklyActivity.map(day => day.sent)
)

  return (
    <PortalLayout currentPage="dashboard">
      <div className="otp-overview">
        <header className="otp-home-heading">
  <div>
    <h1>Dashboard</h1>
    <p>Welcome back. Here is your messaging and credit overview.</p>
  </div>

  <div className="otp-home-actions">
    <button
      type="button"
      className="otp-home-secondary"
      disabled
    >
      Send bulk SMS
    </button>

    <button
      type="button"
      className="otp-home-primary"
      disabled
    >
      Top up credits
    </button>
  </div>
</header>

<section className="otp-home-panel otp-get-started">

  <header className="otp-home-panel-header">
    <h2>Get started</h2>

    <span>
      {progressAvailable
        ? `${completedSteps} of 3 complete`
        : 'Progress unavailable'}
    </span>
  </header>

  <div className="otp-started-row">
    <span className={`otp-step ${hasApplication ? 'completed' : ''}`}>
      {hasApplication ? '✓' : hasApplication === null ? '—' : '1'}
    </span>

    <div className="otp-step-information">
      <h3>Create an application</h3>
      <p>Set up an application to manage your API keys and OTP requests.</p>
    </div>

    <a
  className="otp-step-action"
  href="/applications/create"
>
  Create application
</a>

  </div>

  <div className="otp-started-row">
    <span className={`otp-step ${hasApiKey ? 'completed' : ''}`}>
      {hasApiKey ? '✓' : hasApiKey === null ? '—' : '2'}
    </span>

    <div className="otp-step-information">
      <h3>Generate an API key</h3>
      <p>Use an API key to authenticate requests from your application.</p>
    </div>

    <a
  className="otp-step-action"
  href="/applications"
>
  Manage API keys
</a>

  </div>

  <div className="otp-started-row">
    <span className={`otp-step ${hasSentOtp ? 'completed' : ''}`}>
      {hasSentOtp ? '✓' : hasSentOtp === null ? '—' : '3'}
    </span>

    <div className="otp-step-information">
      <h3>Send your first OTP</h3>
      <p>Connect your application to OTPGuard and send a verification code.</p>
    </div>

    <a className="otp-step-action" href="/otp-logs">
      View OTP logs
    </a>
  </div>

</section>

<section className="otp-home-statistics">

  <div className="otp-home-stat">
    <h3>Available credits</h3>

    <strong>—</strong>

    <p>Current account balance</p>
  </div>

  <div className="otp-home-stat">
    <h3>Sent today</h3>

    <strong>{otpData?.today?.sent ?? '—'}</strong>

  <p>Test messages are not counted</p>
  </div>

  <div className="otp-home-stat">
    <h3>Failed today</h3>

    <strong>{otpData?.today?.failed ?? '—'}</strong>

    <p>Messages that failed to send</p>
  </div>

</section>

<section className="otp-home-panel otp-weekly-activity">

  <header className="otp-home-panel-header">
    <h2>Messages sent in the last 7 days</h2>

    <span>
      {otpData?.weekly_activity
        ? `${weeklyTotal} in total`
        : '—'}
    </span>
  </header>

  {otpData?.weekly_activity ? (
    <div className="otp-weekly-chart">
      {weeklyActivity.map(day => (
        <div className="otp-chart-day" key={day.date}>

          <span className="otp-chart-count">
            {day.sent}
          </span>

          <div className="otp-chart-track">
            <div
              className="otp-chart-bar"
              style={{
                height: `${(day.sent / maxDailySent) * 100}%`
              }}
            />
          </div>

          <span className="otp-chart-label">
            {day.label}
          </span>

        </div>
      ))}
    </div>
  ) : (
    <p className="otp-chart-unavailable">
      Message activity unavailable.
    </p>
  )}

</section>

<div className="otp-home-recent">

  <section className="otp-home-panel">

    <header className="otp-home-panel-header">
      <h2>Latest messages</h2>

      <div className="otp-panel-links">
        <a href="/otp-logs">All OTPs</a>
        <button type="button" disabled>All SMS</button>
      </div>
    </header>

    {!otpData ? (
      <div className="otp-home-empty">
        Message activity unavailable.
      </div>
    ) : otpData.logs.data.length === 0 ? (
      <div className="otp-home-empty">
        No messages yet.
      </div>
    ) : (
      otpData.logs.data.slice(0, 3).map(message => (
        <div
          className="otp-recent-message"
          key={message.challenge_id}
        >
          <div>
            <h3>{message.application_name}</h3>

           <p>
              {message.environment === 'sandbox' ? 'Sandbox OTP' : 'OTP'}
              {' · •••••• '}
              {String(message.recipient ?? '').replace(/\D/g, '').slice(-4)}
            </p>

          </div>

          <span className={`otp-message-status ${message.status}`}>
            {message.status}
          </span>
        </div>
      ))
    )}

  </section>

  <section className="otp-home-panel">

    <header className="otp-home-panel-header">
      <h2>Latest credit changes</h2>

      <div className="otp-panel-links">
        <button type="button" disabled>See all</button>
      </div>
    </header>

    <div className="otp-home-empty">
      Credit activity is not available yet.
    </div>

  </section>

</div>

        <section className="otp-home-panel" aria-labelledby="recent-applications">

  <header className="otp-home-panel-header">
    <h2 id="recent-applications">Your applications</h2>

    <div className="otp-panel-links">
      <a href="/applications/create">Create new app</a>
      <a href="/applications">See all</a>
    </div>
  </header>

  {error && (
    <div className="otp-home-empty">
      <p>Couldn't load your applications.</p>

      <button
        type="button"
        onClick={() => {
          setError(false)
          setLoadAttempt(attempt => attempt + 1)
        }}
      >
        Try again
      </button>
    </div>
  )}

  {!error && applications === null && (
    <div className="otp-home-empty">
      Loading applications...
    </div>
  )}

  {applications?.length === 0 && (
    <div className="otp-home-empty">
      No applications yet.
    </div>
  )}

  {applications?.slice(0, 5).map(application => (
    <a
      key={application.id}
      href={`/applications/${application.id}`}
      className="otp-home-app-row"
    >
      <div className="otp-home-app-details">
        <h3>{application.name}</h3>

        <p>
          {application.active_api_keys_count}{' '}
          {Number(application.active_api_keys_count) === 1
            ? 'active API key'
            : 'active API keys'}
        </p>
      </div>

      <div className="otp-home-app-badges">

        <span className={`otp-home-app-badge ${application.environment}`}>
          {application.environment}
        </span>

        <span className={`otp-home-app-badge ${application.status}`}>
          {application.status === 'inactive'
            ? 'Disabled'
            : 'Active'}
        </span>

      </div>
    </a>
  ))}

</section>

      </div>
    </PortalLayout>
  )
}
