import { redirectToLogin } from './redirectToLogin.js'
import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'
import ApplicationKeys from './ApplicationKeys.jsx'

export default function ApplicationDetailsPage({ id }) {
  const [application, setApplication] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadApplication() {
      try {
        const response = await fetch(`/auth/applications/${id}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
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
        if (!controller.signal.aborted) setError('Could not load the application. Refresh to try again.')
      }
    }

    loadApplication()
    return () => controller.abort()
  }, [id])

  return (
    <PortalLayout currentPage="applications">
      <a className="underline" href="/applications">Back to applications</a>
      <header className="otp-dashboard-intro mt-4">
        <h1>{application?.name ?? 'Application details'}</h1>
      </header>
      {error && <p role="alert">{error}</p>}
      {!application && !error && <p role="status">Loading application…</p>}
      {application && (
        <dl className="otp-dashboard-metrics">
          <div>
            <dt>Application ID</dt>
            <dd><code>{application.id}</code></dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd><time dateTime={application.created_at}>{new Date(application.created_at).toLocaleDateString()}</time></dd>
          </div>
        </dl>
      )}
      {application && <ApplicationKeys key={id} applicationId={id} />}
    </PortalLayout>
  )
}
