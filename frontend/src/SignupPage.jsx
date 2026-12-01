import { useState } from 'react'

export default function SignupPage() {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)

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
        setShowPassword(false)
        setShowConfirmation(false)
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
          Mobile number
          <input
            className="rounded border px-3 py-2"
            type="tel"
            name="phone_number"
            autoComplete="tel"
            placeholder="9841234567"
            required
          />
        </label>

        <label className="grid gap-1">
          Password
          <input
            className="rounded border px-3 py-2"
            id="signup-password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <button
          type="button"
          className="justify-self-start text-sm underline"
          aria-controls="signup-password"
          onClick={() => setShowPassword((visible) => !visible)}
        >
          {showPassword ? 'Hide password' : 'Show password'}
        </button>

        <label className="grid gap-1">
          Confirm password
          <input
            className="rounded border px-3 py-2"
            id="signup-password-confirmation"
            type={showConfirmation ? 'text' : 'password'}
            name="password_confirmation"
            autoComplete="new-password"
            required
          />
        </label>

        <button
          type="button"
          className="justify-self-start text-sm underline"
          aria-controls="signup-password-confirmation"
          onClick={() => setShowConfirmation((visible) => !visible)}
        >
          {showConfirmation ? 'Hide password confirmation' : 'Show password confirmation'}
        </button>

        <button
          className="otp-primary rounded px-4 py-2"
          type="submit"
          disabled={submitting}
        >
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>

        <p role="status">{message}</p>
      </form>

      <a href="/login" className="mt-4 inline-block underline">Log in</a>
      <a href="/" className="ml-4 inline-block underline">Back to home</a>
    </main>
  )
}
