import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

const legacyTarget = resolve("node_modules/@capacitor/camera/android/src/main/java/com/capacitorjs/plugins/camera/LegacyCameraFlow.java")
const cameraUtilsTarget = resolve("node_modules/@capacitor/camera/android/src/main/java/com/capacitorjs/plugins/camera/CameraUtils.java")

if (!existsSync(legacyTarget) || !existsSync(cameraUtilsTarget)) {
  if (process.env.VERCEL) {
    console.log("Skipping Capacitor Camera Android patch during the Vercel web build.")
    process.exit(0)
  }

  throw new Error("Capacitor Camera Android source is missing; review the installed plugin version.")
}

function patchFile(target, original, secured) {
  const source = readFileSync(target, "utf8")
  if (source.includes(secured)) return
  if (!source.includes(original)) throw new Error(`Capacitor Camera implementation changed at ${target}; review FileProvider scope before building.`)
  writeFileSync(target, source.replace(original, secured), "utf8")
}

patchFile(
  legacyTarget,
  `        File cacheDir = context.getCacheDir();\n        return new File(cacheDir, filename);`,
  `        File cacheDir = new File(context.getCacheDir(), "kryvio-camera");\n        if (!cacheDir.exists() && !cacheDir.mkdirs()) {\n            throw new IllegalStateException("Unable to create Kryvio camera cache");\n        }\n        return new File(cacheDir, filename);`,
)

patchFile(
  cameraUtilsTarget,
  `        File storageDir = activity.getExternalFilesDir(Environment.DIRECTORY_PICTURES);\n\n        File image = File.createTempFile(imageFileName, /* prefix */ ".jpg", /* suffix */ storageDir /* directory */);`,
  `        File storageDir = new File(activity.getCacheDir(), "kryvio-camera");\n        if (!storageDir.exists() && !storageDir.mkdirs()) {\n            throw new IOException("Unable to create Kryvio camera cache");\n        }\n\n        File image = File.createTempFile(imageFileName, /* prefix */ ".jpg", /* suffix */ storageDir /* directory */);`,
)
