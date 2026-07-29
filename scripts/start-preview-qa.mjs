import { randomUUID } from "node:crypto"
import { existsSync } from "node:fs"
import { readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import { spawn, spawnSync } from "node:child_process"
import { validateBuildEnvironment } from "./build-environment.mjs"
import {
  acquireNextBuildLock,
  materializeQaRoutes,
  removeGeneratedQaRoutes,
  removeQaGeneratedNextTypes,
} from "./qa-route-overlay.mjs"

const root = resolve(import.meta.dirname, "..")
const pulledPath = resolve(tmpdir(), `kryvio-preview-runtime-${randomUUID()}.env`)
let releaseLock

try {
  const vercel = vercelCommand()
  const pull = spawnSync(vercel.command, [
    ...vercel.args,
    "env",
    "pull",
    pulledPath,
    "--environment=preview",
    "--yes",
  ], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
  if (pull.status !== 0) throw new Error("preview_environment_pull_failed")

  const [runtimeContents, qaContents, appContents, mobileContents, productionContents, cliContents] = await Promise.all([
    readFile(pulledPath, "utf8"),
    readFile(resolve(root, ".env.qa.local"), "utf8"),
    readFile(resolve(root, ".env.development.local"), "utf8"),
    readFile(resolve(root, "mobile/.env.qa.local"), "utf8"),
    readFile(resolve(root, ".env.local"), "utf8"),
    readFile(resolve(root, "supabase/.temp/project-ref"), "utf8"),
  ])
  const runtime = parseEnv(runtimeContents)
  const qa = parseEnv(qaContents)
  const app = parseEnv(appContents)
  const mobile = parseEnv(mobileContents)
  const production = parseEnv(productionContents)
  const expected = required(qa, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
  const previewServiceRole = required(app, "SUPABASE_SERVICE_ROLE_KEY")
  const refs = [
    required(app, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF"),
    projectRef(required(runtime, "NEXT_PUBLIC_SUPABASE_URL")),
    projectRef(required(app, "NEXT_PUBLIC_SUPABASE_URL")),
    projectRef(required(mobile, "VITE_SUPABASE_URL")),
    cliContents.trim(),
  ]
  if (refs.some((value) => value !== expected) || projectRef(required(production, "NEXT_PUBLIC_SUPABASE_URL")) === expected) {
    throw new Error("BLOCKED — TARGET IS NOT CONFIRMED PREVIEW")
  }
  if (!runtime.AI_GATEWAY_FOOD_MODEL) throw new Error("preview_food_model_missing")
  if (!runtime.VERCEL_OIDC_TOKEN && !runtime.AI_GATEWAY_API_KEY) throw new Error("preview_gateway_auth_missing")
  if (runtime.VERCEL_OIDC_TOKEN && tokenExpiresWithin(runtime.VERCEL_OIDC_TOKEN, 15 * 60)) {
    throw new Error("preview_oidc_expired_or_expiring")
  }

  const childEnv = {
    ...process.env,
    ...runtime,
    ...qa,
    VERCEL_ENV: "preview",
    KRYVIO_BUILD_TARGET: "preview",
    KRYVIO_QA_ROUTE_OVERLAY_READY: "1",
    KRYVIO_EXPECTED_SUPABASE_PROJECT_REF: expected,
    KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: expected,
    SUPABASE_SERVICE_ROLE_KEY: previewServiceRole,
    COACH_ACTION_SIGNING_SECRET: runtime.COACH_ACTION_SIGNING_SECRET || randomUUID(),
    COACH_REVIEW_SIGNING_SECRET: runtime.COACH_REVIEW_SIGNING_SECRET || randomUUID(),
  }
  validateBuildEnvironment("preview", childEnv, { requireQaOverlay: true })
  releaseLock = await acquireNextBuildLock(root)
  await materializeQaRoutes(root)

  const child = spawn(process.execPath, [
    resolve(root, "node_modules/next/dist/bin/next"),
    "dev",
    "--hostname",
    process.env.KRYVIO_QA_HOST || "127.0.0.1",
    "--port",
    process.env.KRYVIO_QA_PORT || "3010",
  ], {
    cwd: root,
    env: childEnv,
    stdio: "inherit",
    windowsHide: true,
  })
  const terminate = () => child.kill("SIGTERM")
  process.once("SIGINT", terminate)
  process.once("SIGTERM", terminate)
  console.log("Kryvio Preview QA runtime target verified; starting with fresh provider credentials.")
  const exitCode = await new Promise((resolveExit, reject) => {
    child.once("error", reject)
    child.once("exit", (code, signal) => {
      resolveExit(code ?? (signal ? 1 : 0))
    })
  })
  process.off("SIGINT", terminate)
  process.off("SIGTERM", terminate)
  process.exitCode = exitCode
} catch (error) {
  console.error(error instanceof Error ? error.message : "preview_qa_start_failed")
  process.exitCode = 1
} finally {
  await removeGeneratedQaRoutes(root).catch(() => {
    process.exitCode = 1
  })
  await removeQaGeneratedNextTypes(root).catch(() => {
    process.exitCode = 1
  })
  await releaseLock?.().catch(() => {
    process.exitCode = 1
  })
  await rm(pulledPath, { force: true }).catch(() => undefined)
}

function vercelCommand() {
  if (process.platform !== "win32") return { command: "vercel", args: [] }
  const cli = resolve(process.env.APPDATA || "", "npm", "node_modules", "vercel", "dist", "vc.js")
  if (!existsSync(cli)) throw new Error("preview_vercel_cli_missing")
  return { command: process.execPath, args: [cli] }
}

function parseEnv(contents) {
  const values = {}
  for (const rawLine of contents.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) continue
    const separator = line.indexOf("=")
    if (separator < 1) continue
    const key = line.slice(0, separator).trim()
    let value = line.slice(separator + 1).trim()
    if (
      value.length >= 2
      && (value.startsWith("\"") && value.endsWith("\"") || value.startsWith("'") && value.endsWith("'"))
    ) value = value.slice(1, -1)
    values[key] = value.replace(/\\n/g, "\n")
  }
  return values
}

function required(values, key) {
  const value = String(values[key] || "").trim()
  if (!value) throw new Error(`preview_setting_missing:${key}`)
  return value
}

function projectRef(url) {
  return new URL(url).hostname.split(".")[0]
}

function tokenExpiresWithin(token, seconds) {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"))
    return !Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000) + seconds
  } catch {
    return true
  }
}
