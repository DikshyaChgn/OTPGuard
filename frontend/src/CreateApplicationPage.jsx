import { redirectToLogin } from './redirectToLogin.js'
import { useState } from 'react'
import PortalLayout from './PortalLayout.jsx'

export default function CreateApplicationPage() {
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  async function createApplication(event) {
    event.preventDefault()
    if (creating) return

    const form = event.currentTarget
    const name = String(new FormData(form).get('name') ?? '').trim()
    if (!name) {
      setCreateError('Enter an application name.')
      return
    }

    setCreating(true)
    setCreateError('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })
      if (!csrf.ok) throw new Error()
      const { token } = await csrf.json()

      const response = await fetch('/auth/applications', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        body: JSON.stringify({ name }),
      })

      if (response.status === 401) {
        redirectToLogin()
        return
      }

      const data = await response.json()
      if (!response.ok) {
        setCreateError(data.errors?.name?.[0] || data.message || 'Could not create the application.')
        return
      }

      window.location.replace(`/applications/${data.id}`)
    } catch {
      setCreateError('Could not create the application. Try again.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <PortalLayout currentPage="applications">
      <header className="otp-dashboard-intro">
        <div>
          <h1>Create application</h1>
          <p>Give your application a name to identify it in OTPGuard.</p>
        </div>
      </header>

      <form className="otp-dashboard-panel mt-4 grid max-w-2xl gap-5" onSubmit={createApplication}>
        <label className="grid gap-2">
          Application name
          <input className="rounded border px-3 py-2" name="name" maxLength={255}
            placeholder="My Shop" required />
        </label>
        {createError && <p role="alert">{createError}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button className="otp-primary rounded px-4 py-2 no-underline" type="submit" disabled={creating}>
            {creating ? 'Creating…' : 'Create application'}
          </button>
          <a className="otp-dashboard-action" href="/applications">Cancel</a>
        </div>
      </form>
    </PortalLayout>
  )
}
