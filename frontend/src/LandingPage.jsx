import PublicHeader from './PublicHeader.jsx'

const steps = [
  ['Request a code', 'Your app asks OTPGuard for a one-time code.'],
  ['Send it by SMS', 'The user receives the code on their phone.'],
  ['Verify the code', 'Your app checks the code the user entered.'],
]

const useCases = [
  ['Signup verification', 'Confirm a phone number before activating a new account.'],
  ['Login verification', 'Ask for a one-time code when someone signs in from a new device.'],
  ['Account recovery', 'Check access to the phone number on file before resetting a password.'],
]

export default function LandingPage() {
  return (
    <div className="landing-page min-h-svh bg-[#121826] text-[#f6f4ef]">
      <PublicHeader />

      <main>
        <section aria-labelledby="landing-title" className="landing-width landing-hero">
          <div className="landing-intro">
            <h1 id="landing-title" className="landing-title">
              OTP verification
              <span>for your app</span>
            </h1>
            <p>Send and verify one-time codes with a single API.</p>
            <a className="landing-button landing-start" href="/signup">
              Get started <span aria-hidden="true">→</span>
            </a>
          </div>

          <section id="how-it-works" aria-labelledby="flow-title" className="landing-flow scroll-mt-32! max-[800px]:scroll-mt-48!">
            <div className="landing-flow-heading">
              <h2 id="flow-title">How OTP works</h2>
              <span>Example flow</span>
            </div>
            <ol>
              {steps.map(([title, description], index) => (
                <li key={title}>
                  <span className="landing-step-number" aria-hidden="true">{index + 1}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </section>

        <section id="use-cases" aria-labelledby="use-cases-title" className="scroll-mt-32 max-[800px]:scroll-mt-48 border-t border-white/10 bg-[#151e2c] text-[#f6f4ef]">
          <div className="landing-width py-12 sm:py-16">
            <h2 id="use-cases-title" className="landing-section-title">What you can build</h2>
            <div className="mt-7 grid divide-y divide-white/15 border border-white/15 md:grid-cols-3 md:divide-x md:divide-y-0">
              {useCases.map(([title, description]) => (
                <article key={title} className="px-5 py-5 md:px-6 md:py-6 lg:px-8">
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2! max-w-[34ch] text-sm leading-relaxed text-[#acb7c6]">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/20 bg-[#121826]">
        <div className="landing-width flex flex-wrap items-center justify-between gap-3 py-5 text-sm text-[#b8c4d2]">
          <div>
            <a href="/" className="font-semibold text-[#f6f4ef]">OTPGuard</a>
            <p className="mt-1!">One-time codes for the apps Nepal uses.</p>
          </div>
          <a className="hover:underline" href="/login">Log in <span aria-hidden="true">→</span></a>
        </div>
      </footer>
    </div>
  )
}
