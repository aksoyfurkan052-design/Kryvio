import { spawn } from "node:child_process"
import { resolve } from "node:path"
import { validateBuildEnvironment, resolveBuildTarget } from "./build-environment.mjs"
import {
  acquireNextBuildLock,
  assertQaRoutesAbsent,
  clearNextBuildOutput,
  materializeQaRoutes,
  removeGeneratedQaRoutes,
  removeQaGeneratedNextTypes,
} from "./qa-route-overlay.mjs"
import { verifyNextBuildGraph } from "./verify-next-build.mjs"

const root = resolve(import.meta.dirname, "..")
let releaseLock
let buildTarget

try {
  const explicitTarget = process.argv[2]
  const target = resolveBuildTarget(explicitTarget, process.env)
  buildTarget = target
  const childEnv = {
    ...process.env,
    NODE_ENV: "production",
    KRYVIO_BUILD_TARGET: target,
    KRYVIO_QA_ROUTE_OVERLAY_READY: target === "preview" ? "1" : "0",
  }
  validateBuildEnvironment(target, childEnv, { requireQaOverlay: true })

  releaseLock = await acquireNextBuildLock(root)
  await clearNextBuildOutput(root)
  if (target === "preview") {
    await materializeQaRoutes(root)
  } else {
    await removeGeneratedQaRoutes(root)
    await assertQaRoutesAbsent(root)
  }

  const status = await runNextBuild(childEnv)
  if (status !== 0) throw new Error(`next_build_failed:${status}`)
  const result = await verifyNextBuildGraph(root, target)
  console.log(`Kryvio ${target} build graph verified (${result.manifestCount} manifests).`)
} catch (error) {
  console.error(error instanceof Error ? error.message : "kryvio_build_failed")
  process.exitCode = 1
} finally {
  await removeGeneratedQaRoutes(root).catch((error) => {
    console.error(error instanceof Error ? error.message : "qa_route_cleanup_failed")
    process.exitCode = 1
  })
  if (buildTarget === "preview") {
    await removeQaGeneratedNextTypes(root).catch(() => {
      console.error("qa_next_types_cleanup_failed")
      process.exitCode = 1
    })
  }
  await releaseLock?.().catch(() => {
    console.error("next_build_lock_cleanup_failed")
    process.exitCode = 1
  })
}

function runNextBuild(env) {
  return new Promise((resolveStatus, reject) => {
    const child = spawn(process.execPath, [
      resolve(root, "node_modules/next/dist/bin/next"),
      "build",
    ], {
      cwd: root,
      env,
      stdio: "inherit",
      windowsHide: true,
    })
    child.once("error", reject)
    child.once("exit", (code, signal) => {
      resolveStatus(code ?? (signal ? 1 : 0))
    })
  })
}
