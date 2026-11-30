import { useState } from 'react'
export default function LoginPage() {

    const [message, setMessage] = useState('')

async function handleSubmit(event) {
  event.preventDefault()
  setMessage('')

  const form = new FormData(event.currentTarget)

  try {
    const csrfResponse = await fetch('/auth/csrf-token', {
      headers: { Accept: 'application/json' },
    })

    if (!csrfResponse.ok) {
      setMessage('Could not start the login session. Try again.')
      return
    }

    const { token } = await csrfResponse.json()

    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': token,
      },
      body: JSON.stringify({
        email: form.get('email'),
        password: form.get('password'),
      }),
    })

    const data = await response.json()
    setMessage(
      response.ok ? 'Logged in successfully.' : data.message || 'Login failed.',
    )
  } catch {
    setMessage('Could not complete login. Try again.')
  }
}

return (

    <main className="mx-auto max-w-sm px-6 py-16 text-left">
      <h1 className="text-3xl font-bold">Log in to OTPGuard</h1>

      <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-1">
          Email
          <input
            className="rounded border px-3 py-2"
            type="email"
            name="email"
            autoComplete="username"
            required
          />
        </label>

        <label className="grid gap-1">
          Password
          <input
            className="rounded border px-3 py-2"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>

        <button className="rounded bg-indigo-700 px-4 py-2 text-white" type="submit">
          Log in
        </button>
        {message && <p role="status">{message}</p>}
      </form>

      <a href="/" className="mt-4 inline-block underline">Back to home</a>
    </main>
  )
}