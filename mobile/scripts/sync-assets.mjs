import { copyFile, mkdir, readdir, rm } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const mobileRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const productRoot = join(mobileRoot, "..", "public")
let count = 0

for (const group of ["recipes", "foods", "icons"]) {
  const source = join(productRoot, group)
  const destination = join(mobileRoot, "public", group)
  await rm(destination, { recursive: true, force: true })
  await mkdir(destination, { recursive: true })
  await copyTree(source, destination)
}

for (const file of ["icon-192.png", "icon-512.png"]) {
  await copyFile(join(productRoot, file), join(mobileRoot, "public", file))
  count += 1
}

process.stdout.write(`Synced ${count} product assets.\n`)

async function copyTree(source, destination) {
  const entries = await readdir(source, { withFileTypes: true })
  for (const entry of entries) {
    const from = join(source, entry.name)
    const to = join(destination, entry.name)
    if (entry.isDirectory()) {
      await mkdir(to, { recursive: true })
      await copyTree(from, to)
    } else {
      await copyFile(from, to)
      count += 1
    }
  }
}
