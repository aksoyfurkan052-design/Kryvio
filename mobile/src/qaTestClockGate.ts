export function qaTestClockEnabled() {
  return typeof __KRYVIO_QA_INSTRUMENTATION__ !== "undefined"
    && __KRYVIO_QA_INSTRUMENTATION__
    && typeof __KRYVIO_RELEASE_MODE__ !== "undefined"
    && __KRYVIO_RELEASE_MODE__ === "preview"
}
