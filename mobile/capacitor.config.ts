import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  appId: "com.kryvio.app",
  appName: "Kryvio",
  webDir: "dist",
  loggingBehavior: "none",
  plugins: {
    SplashScreen: { launchShowDuration: 0 },
    LocalNotifications: {
      iconColor: "#D8D4CB",
    },
  },
}

export default config
