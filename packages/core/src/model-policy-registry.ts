export const MODEL_POLICY_REGISTRY_SCHEMA_VERSION = 1 as const

export type RegistryStatus = "draft" | "shadow" | "preview" | "production" | "retired"

export interface IntelligenceModelRegistryEntry {
  modelId: string
  modelFamily: string
  version: string
  featureSchema: string
  labelSchema: string
  trainingDatasetVersion: string | null
  trainingCodeHash: string | null
  artifactHash: string | null
  evaluationResultId: string
  calibrationResultId: string | null
  intendedScope: string[]
  prohibitedScope: string[]
  createdAt: string
  approvedAt: string | null
  status: RegistryStatus
  rollbackTarget: string | null
  schemaVersion: typeof MODEL_POLICY_REGISTRY_SCHEMA_VERSION
}

export interface IntelligencePolicyRegistryEntry {
  policyId: string
  version: string
  codeHash: string
  evaluationResultId: string
  intendedScope: string[]
  prohibitedScope: string[]
  createdAt: string
  approvedAt: string | null
  status: RegistryStatus
  rollbackTarget: string | null
  schemaVersion: typeof MODEL_POLICY_REGISTRY_SCHEMA_VERSION
}

export function registryActivationDecision(
  entry: IntelligenceModelRegistryEntry | IntelligencePolicyRegistryEntry,
  target: "preview" | "production",
): { allowed: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (entry.schemaVersion !== MODEL_POLICY_REGISTRY_SCHEMA_VERSION) reasons.push("schema_version_mismatch")
  if (!entry.approvedAt) reasons.push("owner_approval_missing")
  if (!/^[a-f0-9]{64}$/i.test("codeHash" in entry ? entry.codeHash : entry.trainingCodeHash ?? "")) reasons.push("code_hash_missing")
  if (!(entry.evaluationResultId?.trim())) reasons.push("evaluation_missing")
  if (target === "production" && entry.status !== "production") reasons.push("production_status_missing")
  if (target === "preview" && !["preview", "production"].includes(entry.status)) reasons.push("preview_status_missing")
  if (entry.status === "retired") reasons.push("entry_retired")
  return { allowed: reasons.length === 0, reasons }
}
