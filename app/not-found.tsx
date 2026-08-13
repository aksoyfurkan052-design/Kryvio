import Link from "next/link"

export default function NotFound() {
  return <main className="grid min-h-dvh place-items-center bg-[var(--color-background-base)] px-6 text-[var(--color-text-primary)]">
    <section className="w-full max-w-md">
      <p className="text-sm font-semibold text-[var(--color-accent-primary)]">404</p>
      <h1 className="mt-3 text-3xl font-semibold">This page does not exist.</h1>
      <p className="mt-3 leading-7 text-[var(--color-text-secondary)]">The address may be outdated. Your Kryvio account and saved data are unchanged.</p>
      <Link href="/" className="mt-7 inline-flex min-h-12 items-center rounded-[var(--radius-control)] bg-[var(--color-text-primary)] px-5 font-semibold text-[var(--color-text-inverse)]">Open Kryvio</Link>
    </section>
  </main>
}
