import { redirectToLogin } from './redirectToLogin.js'
import { useState } from 'react'
import PortalLayout from './PortalLayout.jsx'

import './ApplicationManagement.css'

function Choice({ name, title, options, hint }) {
  return (
    <fieldset className="otp-choice">
      <legend>{title} <span aria-hidden="true">*</span></legend>
      <div>
        {options.map(([value, label], index) => (
          <label key={value}>
            <input type="radio" name={name} value={value} defaultChecked={index === 0} required />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <small>{hint}</small>
    </fieldset>
  )
}

export default function CreateApplicationPage() {
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  async function createApplication(event) {
    event.preventDefault()
    if (creating) return

    const form = event.currentTarget
   const formData = new FormData(form)

const name = String(formData.get('name') ?? '').trim()

const description = String(
  formData.get('description') ?? ''
).trim()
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
       body: JSON.stringify({
          name, description,
          environment: formData.get('environment'),
          status: formData.get('status'),
        }),
      })

      if (response.status === 401) {
        redirectToLogin()
        return
      }

      const data = await response.json()
      if (!response.ok) {
       setCreateError(
  data.errors?.name?.[0] ||
  data.errors?.description?.[0] ||
  data.message ||
  'Could not create the application.'
)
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
  <input
    className="rounded border px-3 py-2"
    name="name"
    maxLength={255}
    placeholder="My Shop"
    required
  />
</label>

<label className="grid gap-2">
  Description (optional)
  <textarea
    className="rounded border px-3 py-2"
    name="description"
    maxLength={1000}
    rows={4}
    placeholder="Describe your application"
  />
</label>
        <Choice name="environment" title="Environment"
          options={[['sandbox', 'Sandbox'], ['production', 'Production']]}
          hint="Environment labels are for reporting only. Sandbox can still send real SMS." />
        <Choice name="status" title="Initial status"
          options={[['active', 'Active'], ['inactive', 'Disabled']]}
          hint="Disabled applications block API requests with any of their keys." />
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
