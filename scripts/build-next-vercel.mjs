import { randomUUID } from "node:crypto"
import { existsSync } from "node:fs"
import { readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import { spawn, spawnSync } from "node:child_process"
import { normalizeBuildTarget, validateBuildEnvironment } from "./build-environment.mjs"

const root = resolve(import.meta.dirname, "..")
const target = normalizeBuildTarget(process.argv[2])
const pulledPath = resolve(tmpdir(), `kryvio-${target}-build-${randomUUID()}.env`)

try {
  const vercel = vercelCommand()
  const pull = spawnSync(vercel.command, [
    ...vercel.args,
    "env",
    "pull",
    pulledPath,
    `--environment=${target}`,
    "--yes",
  ], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  })
  if (pull.status !== 0) throw new Error(`vercel_${target}_environment_pull_failed`)

  const [pulledContents, qaContents, mobileContents] = await Promise.all([
    readFile(pulledPath, "utf8"),
    readFile(resolve(root, ".env.qa.local"), "utf8"),
    readFile(resolve(root, target === "preview" ? "mobile/.env.qa.local" : "mobile/.env.local"), "utf8"),
  ])
  const pulled = parseEnv(pulledContents)
  const qa = parseEnv(qaContents)
  const mobile = parseEnv(mobileContents)
  const previewRef = required(qa, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
  const expectedRef = target === "preview"
    ? previewRef
    : projectRef(required(mobile, "VITE_SUPABASE_URL"))
  if (projectRef(required(pulled, "NEXT_PUBLIC_SUPABASE_URL")) !== expectedRef) {
    throw new Error(`${target}_project_ref_mismatch`)
  }
  if (target === "preview" && projectRef(required(mobile, "VITE_SUPABASE_URL")) !== previewRef) {
    throw new Error("preview_mobile_project_ref_mismatch")
  }
  if (target === "production" && expectedRef === previewRef) {
    throw new Error("production_points_to_preview")
  }

  const deploymentOrigin = target === "preview" && pulled.VERCEL_URL
    ? `https://${String(pulled.VERCEL_URL).replace(/^https?:\/\//, "")}`
    : required(pulled, "NEXT_PUBLIC_APP_URL")
  const childEnv = {
    ...process.env,
    ...pulled,
    KRYVIO_BUILD_TARGET: target,
    KRYVIO_EXPECTED_SUPABASE_PROJECT_REF: expectedRef,
    KRYVIO_EXPECTED_PREVIEW_PROJECT_REF: previewRef,
    NEXT_PUBLIC_APP_URL: deploymentOrigin,
    NEXT_PUBLIC_SITE_URL: deploymentOrigin,
    KRYVIO_QA_ROUTE_OVERLAY_READY: target === "preview" ? "1" : "0",
  }
  validateBuildEnvironment(target, childEnv, { requireQaOverlay: true })

  const exitCode = await spawnBuild(target, childEnv)
  if (exitCode !== 0) throw new Error(`vercel_${target}_build_failed:${exitCode}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : "vercel_build_failed")
  process.exitCode = 1
} finally {
  await rm(pulledPath, { force: true }).catch(() => undefined)
}

function spawnBuild(buildTarget, env) {
  return new Promise((resolveExit, reject) => {
    const child = spawn(process.execPath, [
      resolve(root, "scripts/build-next.mjs"),
      buildTarget,
    ], {
      cwd: root,
      env,
      stdio: "inherit",
      windowsHide: true,
    })
    child.once("error", reject)
    child.once("exit", (code, signal) => resolveExit(code ?? (signal ? 1 : 0)))
  })
}

function vercelCommand() {
  if (process.platform !== "win32") return { command: "vercel", args: [] }
  const cli = resolve(process.env.APPDATA || "", "npm", "node_modules", "vercel", "dist", "vc.js")
  if (!existsSync(cli)) throw new Error("vercel_cli_missing")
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
  if (!value) throw new Error(`${target}_setting_missing:${key}`)
  return value
}

function projectRef(url) {
  try {
    return new URL(url).hostname.split(".")[0]
  } catch {
    throw new Error(`${target}_supabase_url_invalid`)
  }
}
