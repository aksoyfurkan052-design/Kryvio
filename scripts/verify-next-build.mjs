import { access, readFile, readdir } from "node:fs/promises"
import { constants } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { normalizeBuildTarget } from "./build-environment.mjs"

const QA_ROUTE_TOKENS = Object.freeze({
  envCheck: ["/api/env-check", "app/api/env-check"],
  debug: ["/debug", "app/debug"],
})

export async function verifyNextBuildGraph(root, targetInput) {
  const target = normalizeBuildTarget(targetInput)
  const nextRoot = resolve(root, ".next")
  await access(nextRoot, constants.R_OK)
  const manifests = await findManifestFiles(nextRoot)
  if (manifests.length === 0) throw new Error("next_manifest_missing")

  const contents = await Promise.all(manifests.map((path) => readFile(path, "utf8")))
  const joined = contents.join("\n")
  const presence = Object.fromEntries(
    Object.entries(QA_ROUTE_TOKENS).map(([key, tokens]) => [key, tokens.some((token) => joined.includes(token))]),
  )

  if (target === "production" && Object.values(presence).some(Boolean)) {
    throw new Error("production_build_graph_contains_qa_routes")
  }
  if (target === "preview" && Object.values(presence).some((value) => !value)) {
    throw new Error("preview_build_graph_missing_qa_routes")
  }

  return Object.freeze({ target, manifestCount: manifests.length, ...presence })
}

async function findManifestFiles(directory) {
  const output = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) {
      output.push(...await findManifestFiles(path))
    } else if (entry.isFile() && entry.name.endsWith("manifest.json")) {
      output.push(path)
    }
  }
  return output
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : ""
if (invokedPath === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, "..")
  verifyNextBuildGraph(root, process.argv[2])
    .then((result) => {
      console.log(`Kryvio ${result.target} manifest verified (${result.manifestCount} manifests).`)
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : "next_manifest_verification_failed")
      process.exitCode = 1
    })
}
