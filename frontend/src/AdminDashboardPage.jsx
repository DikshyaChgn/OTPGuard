import { useEffect, useState } from 'react'
import PortalLayout from './PortalLayout.jsx'
import { redirectToLogin } from './redirectToLogin.js'

export default function AdminDashboardPage() {
  const [access, setAccess] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()

    async function checkAccess() {
      try {
        const response = await fetch('/auth/admin/check', {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        if (controller.signal.aborted) return

        if (response.status === 401) {
          redirectToLogin()
          return
        }

        if (response.status === 403) {
          setAccess('forbidden')
          return
        }

        setAccess(response.ok ? 'granted' : 'error')
      } catch {
        if (!controller.signal.aborted) setAccess('error')
      }
    }

    checkAccess()
    return () => controller.abort()
  }, [])

  if (access !== 'granted') {
    return (
      <main className="mx-auto w-full max-w-xl px-6 py-16">
        {access === 'loading' && <p role="status">Checking admin access…</p>}
        {access === 'error' && <p role="alert">Could not verify admin access. Refresh and try again.</p>}
        {access === 'forbidden' && (
          <>
            <p role="alert">This page requires an admin account.</p>
            <a href="/dashboard" className="mt-4 inline-block underline">Go to the developer dashboard</a>
          </>
        )}
      </main>
    )
  }

  return (
    <PortalLayout currentPage="dashboard" admin>
      <h1>Admin dashboard</h1>
      <p>Top-up review, flagged templates, and platform logs are not available yet.</p>
    </PortalLayout>
  )
}
