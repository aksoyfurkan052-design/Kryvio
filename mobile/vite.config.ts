import { defineConfig, loadEnv } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  return {
    plugins: [react()],
    resolve: {
      dedupe: ["react", "react-dom", "lucide-react"],
    },
    define: {
      __KRYVIO_API_URL__: JSON.stringify(env.KRYVIO_API_URL || "https://kryvio-v24-adaptive-i18n.vercel.app"),
      __SUPABASE_URL__: JSON.stringify(env.VITE_SUPABASE_URL || ""),
      __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(env.VITE_SUPABASE_PUBLISHABLE_KEY || ""),
      __KRYVIO_LEGAL_NAME__: JSON.stringify(env.KRYVIO_LEGAL_OPERATOR_NAME || env.KRYVIO_LEGAL_NAME || ""),
      __KRYVIO_LEGAL_BUSINESS_NAME__: JSON.stringify(env.KRYVIO_LEGAL_BUSINESS_NAME || ""),
      __KRYVIO_LEGAL_FORM__: JSON.stringify(env.KRYVIO_LEGAL_FORM || ""),
      __KRYVIO_LEGAL_ADDRESS__: JSON.stringify(env.KRYVIO_LEGAL_ADDRESS_LINE1 || env.KRYVIO_LEGAL_ADDRESS || ""),
      __KRYVIO_LEGAL_POSTAL_CODE__: JSON.stringify(env.KRYVIO_LEGAL_POSTAL_CODE || ""),
      __KRYVIO_LEGAL_CITY__: JSON.stringify(env.KRYVIO_LEGAL_CITY || ""),
      __KRYVIO_LEGAL_COUNTRY__: JSON.stringify(env.KRYVIO_LEGAL_COUNTRY || ""),
      __KRYVIO_LEGAL_COMPANY_NUMBER__: JSON.stringify(env.KRYVIO_LEGAL_COMPANY_NUMBER || ""),
      __KRYVIO_LEGAL_REGISTER_COURT__: JSON.stringify(env.KRYVIO_LEGAL_REGISTER_COURT || ""),
      __KRYVIO_LEGAL_VAT_ID__: JSON.stringify(env.KRYVIO_LEGAL_VAT_ID || ""),
      __KRYVIO_LEGAL_TRADE_AUTHORITY__: JSON.stringify(env.KRYVIO_LEGAL_TRADE_AUTHORITY || ""),
      __KRYVIO_LEGAL_CHAMBER_MEMBERSHIP__: JSON.stringify(env.KRYVIO_LEGAL_CHAMBER_MEMBERSHIP || ""),
      __KRYVIO_LEGAL_BUSINESS_PURPOSE__: JSON.stringify(env.KRYVIO_LEGAL_BUSINESS_PURPOSE || ""),
      __KRYVIO_LEGAL_REPRESENTATIVE__: JSON.stringify(env.KRYVIO_LEGAL_REPRESENTATIVE || ""),
      __KRYVIO_LEGAL_MEDIA_OWNER__: JSON.stringify(env.KRYVIO_LEGAL_MEDIA_OWNER || ""),
      __KRYVIO_LEGAL_EDITORIAL_PURPOSE__: JSON.stringify(env.KRYVIO_LEGAL_EDITORIAL_PURPOSE || ""),
      __KRYVIO_LEGAL_PHONE__: JSON.stringify(env.KRYVIO_LEGAL_PHONE || ""),
      __KRYVIO_LEGAL_PUBLIC_EMAIL__: JSON.stringify(env.KRYVIO_LEGAL_PUBLIC_EMAIL || env.KRYVIO_SUPPORT_EMAIL || "support@kryvio.app"),
      __KRYVIO_SUPPORT_EMAIL__: JSON.stringify(env.KRYVIO_SUPPORT_EMAIL || "support@kryvio.app"),
      __KRYVIO_PRIVACY_EMAIL__: JSON.stringify(env.KRYVIO_PRIVACY_EMAIL || "privacy@kryvio.app"),
      __KRYVIO_SECURITY_EMAIL__: JSON.stringify(env.KRYVIO_SECURITY_EMAIL || "security@kryvio.app"),
      __KRYVIO_BILLING_EMAIL__: JSON.stringify(env.KRYVIO_BILLING_EMAIL || "billing@kryvio.app"),
      __KRYVIO_RELEASE_MODE__: JSON.stringify(env.KRYVIO_RELEASE_MODE || "closed_beta"),
      __KRYVIO_QA_INSTRUMENTATION__: JSON.stringify(env.KRYVIO_QA_INSTRUMENTATION === "1"),
    },
    build: {
      outDir: "dist",
      sourcemap: false,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "vendor-react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
              { name: "vendor-supabase", test: /node_modules[\\/]@supabase[\\/]/ },
              { name: "vendor-capacitor", test: /node_modules[\\/](@capacitor|@capgo)[\\/]/ },
              { name: "vendor-icons", test: /node_modules[\\/](@phosphor-icons|lucide-react)[\\/]/ },
              { name: "kryvio-product-ui", test: /packages[\\/]product-ui[\\/]src[\\/]/ },
              { name: "kryvio-core", test: /packages[\\/]core[\\/]src[\\/]/ },
              { name: "mobile-secondary", test: /mobile[\\/]src[\\/]secondary\.tsx$/ },
            ],
          },
        },
      },
    },
  }
})
