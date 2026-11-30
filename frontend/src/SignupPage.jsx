import { useState } from 'react'

export default function SignupPage() {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    const form = event.currentTarget
    const fields = new FormData(form)
    setMessage('')
    setSubmitting(true)

    try {
      const csrfResponse = await fetch('/auth/csrf-token', {
        headers: { Accept: 'application/json' },
      })

      if (!csrfResponse.ok) {
        setMessage('Could not start signup. Try again.')
        return
      }

      const { token } = await csrfResponse.json()
      const response = await fetch('/auth/signup', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': token,
        },
        body: JSON.stringify(Object.fromEntries(fields)),
      })

      const data = await response.json()

      if (response.status === 201) {
        form.reset()
        setMessage('Account created. You can now log in.')
        return
      }

      setMessage(data.message || 'Could not complete signup.')
    } catch {
      setMessage('Could not complete signup. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-sm px-6 py-16 text-left">
      <h1 className="text-3xl font-bold">Create an OTPGuard account</h1>

      <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-1">
          Name
          <input
            className="rounded border px-3 py-2"
            name="name"
            autoComplete="name"
            required
          />
        </label>

        <label className="grid gap-1">
          Email
          <input
            className="rounded border px-3 py-2"
            type="email"
            name="email"
            autoComplete="email"
            required
          />
        </label>

        <label className="grid gap-1">
          Password
          <input
            className="rounded border px-3 py-2"
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <label className="grid gap-1">
          Confirm password
          <input
            className="rounded border px-3 py-2"
            type="password"
            name="password_confirmation"
            autoComplete="new-password"
            required
          />
        </label>

        <button
          className="rounded bg-indigo-700 px-4 py-2 text-white"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>

        <p role="status">{message}</p>
      </form>

      <a href="/login" className="mt-4 inline-block underline">Log in</a>
    </main>
  )
}