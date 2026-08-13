"use client"

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body className="m-0 bg-[#08090b] font-sans text-white">
    <main className="grid min-h-dvh place-items-center px-6">
      <section className="w-full max-w-md">
        <p className="text-sm font-semibold text-amber-300">Kryvio is temporarily unavailable</p>
        <h1 className="mt-3 text-3xl font-semibold">The app could not start.</h1>
        <p className="mt-3 leading-7 text-white/60">Retry first. A temporary startup error does not delete your account or saved data.</p>
        <button type="button" onClick={reset} className="mt-7 min-h-12 rounded-md bg-white px-5 font-semibold text-black">Try again</button>
      </section>
    </main>
  </body></html>
}
