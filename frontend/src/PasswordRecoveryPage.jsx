import { useState } from 'react'

export default function PasswordRecoveryPage({ resetPassword = false }) {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [completed, setCompleted] = useState(false)
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')
  const endpoint = resetPassword ? '/reset-password' : '/forgot-password'

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (resetPassword) fields.token = token

    setSubmitting(true)
    setMessage('')

    try {
      const csrf = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })
      if (!csrf.ok) throw new Error()
      const { token: csrfToken } = await csrf.json()
      const response = await fetch('/auth' + endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': csrfToken,
        },
        body: JSON.stringify(fields),
      })
      const data = await response.json()
      setMessage(data.message || 'Could not complete your request.')
      if (response.ok && resetPassword) {
        window.history.replaceState(null, '', endpoint)
        setCompleted(true)
      }
    } catch {
      setMessage('Could not complete your request. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const missingToken = resetPassword && !token && !completed

  return (
    <main className="mx-auto max-w-sm px-6 py-16 text-left">
      <h1 className="text-3xl font-bold">
        {resetPassword ? 'Reset your password' : 'Forgot your password?'}
      </h1>
      {missingToken && (
        <a className="mt-4 inline-block underline" href="/forgot-password">
          Request a new reset link
        </a>
      )}
      {!missingToken && !completed && (
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-1">
            Email
            <input className="rounded border px-3 py-2" type="email" name="email"
              autoComplete="username" defaultValue={params.get('email') ?? ''} required />
          </label>
          {resetPassword && (
            <>
              <label className="grid gap-1">
                New password
                <input className="rounded border px-3 py-2" type="password" name="password"
                  autoComplete="new-password" minLength={8} required />
              </label>
              <label className="grid gap-1">
                Confirm new password
                <input className="rounded border px-3 py-2" type="password" name="password_confirmation"
                  autoComplete="new-password" minLength={8} required />
              </label>
            </>
          )}
          <button className="otp-primary rounded px-4 py-2" disabled={submitting}>
            {submitting ? 'Please wait…' : resetPassword ? 'Reset password' : 'Send reset link'}
          </button>
        </form>
      )}
      {message && <p className="mt-4" role="status">{message}</p>}
      <a href="/login" className="mt-4 inline-block underline">Back to log in</a>
    </main>
  )
}
