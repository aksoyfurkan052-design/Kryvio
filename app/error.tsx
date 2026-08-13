"use client"

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="grid min-h-dvh place-items-center bg-[var(--color-background-base)] px-6 text-[var(--color-text-primary)]">
    <section className="w-full max-w-md">
      <p className="text-sm font-semibold text-[var(--color-status-warning)]">Kryvio could not load this page</p>
      <h1 className="mt-3 text-3xl font-semibold">Try the request again.</h1>
      <p className="mt-3 leading-7 text-[var(--color-text-secondary)]">Your sign-in and saved data were not changed by this error.</p>
      <button type="button" onClick={reset} className="mt-7 min-h-12 rounded-[var(--radius-control)] bg-[var(--color-text-primary)] px-5 font-semibold text-[var(--color-text-inverse)]">Try again</button>
    </section>
  </main>
}
