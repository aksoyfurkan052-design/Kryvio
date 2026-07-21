type GatewayPrivacyInput = {
  user: string
  tags: string[]
  models?: string[]
}

export function gatewayPrivacyOptions(input: GatewayPrivacyInput) {
  return {
    user: input.user,
    tags: input.tags,
    ...(input.models?.length ? { models: input.models } : {}),
    disallowPromptTraining: true as const,
    ...(isZeroDataRetentionRequired() ? { zeroDataRetention: true as const } : {}),
  }
}

export function gatewayModelProviderOptions(model: string, input: GatewayPrivacyInput) {
  return {
    gateway: gatewayPrivacyOptions(input),
    ...(model.startsWith("google/gemini-2.5")
      ? { google: { thinkingConfig: { thinkingBudget: 0 } } }
      : {}),
  }
}

export function gatewayFallbackModels(value: string | undefined, primary: string | undefined) {
  if (!value) return []
  return [...new Set(value.split(",").map((model) => model.trim()).filter((model) => model.includes("/") && model !== primary))].slice(0, 3)
}

export function isZeroDataRetentionRequired() {
  return process.env.AI_GATEWAY_ZERO_DATA_RETENTION === "required"
}
