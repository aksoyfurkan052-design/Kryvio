import type { LegalDocumentKind } from "@kryvio/core"
import { LegalPage } from "@/components/legal/LegalPage"
import { getActiveLegalProcessors, getPublicLegalConfig } from "@/lib/legalConfig"

export function PublicLegalDocumentPage({ kind }: { kind: LegalDocumentKind }) {
  const provider = getPublicLegalConfig()
  return <LegalPage kind={kind} provider={provider} activeProcessors={getActiveLegalProcessors()} />
}
