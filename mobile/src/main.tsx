import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { startStartupMeasurement } from "./startupMetrics"
import "@kryvio/product-ui/tokens.css"
import "./styles.css"

startStartupMeasurement()
document.documentElement.dataset.kryvioEnvironment = "release"
void start()

async function start() {
  if (__KRYVIO_QA_INSTRUMENTATION__ && __KRYVIO_RELEASE_MODE__ === "preview") {
    const { installQaBootstrap } = await import("./qaBootstrap")
    installQaBootstrap()
  }
  createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>)
}
