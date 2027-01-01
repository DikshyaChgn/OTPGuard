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
      <nav className="otp-manage-breadcrumb" aria-label="Breadcrumb">
  <a href="/dashboard">Dashboard</a>
  <span aria-hidden="true">/</span>
  <a href="/applications">Applications</a>
  <span aria-hidden="true">/</span>
  <span aria-current="page">Create application</span>
</nav>

<header className="otp-create-heading">
  <div>
    <h1>Create application</h1>
    <p>Set up your OTP and SMS integration.</p>
  </div>

  <div className="otp-create-actions">
    <a href="/applications">Cancel</a>

    <button
      type="submit"
      form="create-application-form"
      disabled={creating}
    >
      {creating ? 'Creating…' : 'Create application'}
    </button>
  </div>
</header>

      <form
  id="create-application-form"
  className="otp-create-form"
  onSubmit={createApplication}
>
  <div className="otp-create-section-heading">
    <h2>Basic information</h2>
  </div>
        <label className="grid gap-2">
  <span>
    Application name <span className="otp-required">*</span>
  </span>
  <input
    className="rounded border px-3 py-2"
    name="name"
    maxLength={255}
    placeholder="My Shop"
    required
  />
</label>

<label className="grid gap-2">
  Description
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

      </form>

      <footer className="otp-create-footer">
  <span>
   You can change any setting later from the app page.
  </span>

  <div className="otp-create-actions">
    <a href="/applications">Cancel</a>

    <button
      type="submit"
      form="create-application-form"
      disabled={creating}
    >
      {creating ? 'Creating…' : 'Create application'}
    </button>
  </div>
</footer>
    </PortalLayout>
  )
}
