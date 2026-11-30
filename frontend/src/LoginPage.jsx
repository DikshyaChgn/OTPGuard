export default function LoginPage() {
  return (
    <main className="mx-auto max-w-sm px-6 py-16 text-left">
      <h1 className="text-3xl font-bold">Log in to OTPGuard</h1>

      <form className="mt-6 grid gap-4" onSubmit={(event) => event.preventDefault()}>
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
      </form>

      <a href="/" className="mt-4 inline-block underline">Back to home</a>
    </main>
  )
}