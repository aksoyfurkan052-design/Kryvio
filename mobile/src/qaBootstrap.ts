import { installKryvioQaRuntime } from "./qaRuntime"
import "./qa.css"

export function installQaBootstrap() {
  document.documentElement.dataset.kryvioEnvironment = "preview"
  return installKryvioQaRuntime(true)
}
