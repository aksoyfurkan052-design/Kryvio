import type { Metadata, Viewport } from "next"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import "@kryvio/product-ui/tokens.css"
import "./globals.css"
import { FitCoreProvider } from "@/components/providers/FitCoreProvider"
import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider"
import { assertLegalReleaseReady, getPublicLegalConfig } from "@/lib/legalConfig"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://kryvio-v24-adaptive-i18n.vercel.app"),
  title: { default: "Kryvio", template: "%s | Kryvio" },
  description: "Training, nutrition, recovery and body data connected to your next useful decision.",
  applicationName: "Kryvio",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Kryvio",
    description: "One clear decision for training, nutrition and recovery.",
    type: "website",
    images: [{ url: "/product-scenes/decision-titanium.png", width: 1440, height: 1024, alt: "Kryvio daily decision interface" }],
  },
  twitter: { card: "summary_large_image", title: "Kryvio", description: "Train with clarity.", images: ["/product-scenes/decision-titanium.png"] },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08090b",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  assertLegalReleaseReady(getPublicLegalConfig())
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans antialiased">
        <AnalyticsProvider>
          <FitCoreProvider>{children}</FitCoreProvider>
        </AnalyticsProvider>
      </body>
    </html>
  )
}
