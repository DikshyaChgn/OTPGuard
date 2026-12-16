import PublicHeader from './PublicHeader.jsx'

const publicPageTitles = {
  '/features': 'Features',
  '/pricing': 'Pricing',
  '/contact': 'Contact Us',
  '/developers/docs': 'Documentation',
  '/developers/api-reference': 'API Reference',
  '/developers/sdks': 'SDKs & Packages',
  '/developers/examples': 'Code Examples',
}

export default function PublicInfoPage({ pathname, fallback }) {
  const title = publicPageTitles[pathname]
  if (!title) return fallback

  return (
    <div className="landing-page min-h-svh bg-[#121826] text-[#f6f4ef]">
      <PublicHeader />
      <main className="landing-width py-12 sm:py-16">
        <h1 className="landing-section-title">{title}</h1>
      </main>
    </div>
  )
}
