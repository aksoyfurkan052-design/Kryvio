export type AuthOperationState =
  | "idle"
  | "checking"
  | "verifying"
  | "loading_data"
  | "data_error"
  | "complete"
  | "error"

export type MobileBootstrapErrorCode =
  | "unauthorized"
  | "mfa_required"
  | "beta_access_required"
  | "timeout"
  | "offline"
  | "server_error"
  | "invalid_response"

export type KryvioApiErrorCode =
  | "unauthorized"
  | "health_consent_required"
  | "upgrade_required"
  | "limit_reached"
  | "configuration_missing"
  | "timeout"
  | "offline"
  | "invalid_response"
  | "request_failed"

export class KryvioApiError extends Error {
  readonly code: KryvioApiErrorCode
  readonly status?: number
  readonly serverCode?: string
  readonly retryable: boolean

  constructor(code: KryvioApiErrorCode, options: { status?: number; serverCode?: string; retryable?: boolean; cause?: unknown } = {}) {
    super(code, { cause: options.cause })
    this.name = "KryvioApiError"
    this.code = code
    this.status = options.status
    this.serverCode = options.serverCode
    this.retryable = options.retryable ?? !["health_consent_required", "upgrade_required", "configuration_missing"].includes(code)
  }
}

export function isKryvioApiError(error: unknown): error is KryvioApiError {
  return error instanceof KryvioApiError
    || (typeof error === "object" && error !== null && "name" in error && error.name === "KryvioApiError" && "code" in error)
}

export class MobileBootstrapError extends Error {
  readonly code: MobileBootstrapErrorCode
  readonly status?: number
  readonly retryable: boolean

  constructor(code: MobileBootstrapErrorCode, options: { status?: number; retryable?: boolean; cause?: unknown } = {}) {
    super(code, { cause: options.cause })
    this.name = "MobileBootstrapError"
    this.code = code
    this.status = options.status
    this.retryable = options.retryable ?? !["beta_access_required"].includes(code)
  }
}

export function isMobileBootstrapError(error: unknown): error is MobileBootstrapError {
  return error instanceof MobileBootstrapError
    || (typeof error === "object" && error !== null && "name" in error && error.name === "MobileBootstrapError" && "code" in error)
}

export class OperationTimeoutError extends Error {
  readonly code = "operation_timeout"

  constructor(message = "operation_timeout") {
    super(message)
    this.name = "OperationTimeoutError"
  }
}

export async function withOperationDeadline<T>(
  promise: PromiseLike<T>,
  milliseconds = 12_000,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new OperationTimeoutError()), milliseconds)
  })

  try {
    return await Promise.race([Promise.resolve(promise), timeout])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export function isOperationTimeout(error: unknown) {
  return error instanceof OperationTimeoutError
    || (typeof error === "object" && error !== null && "code" in error && error.code === "operation_timeout")
}

export type MfaVerificationData<TUser> = {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
  user: TUser
}

export type MfaSession<TUser> = MfaVerificationData<TUser> & { expires_at: number }

export function sessionFromMfaVerification<TUser>(data: MfaVerificationData<TUser>, now = Date.now()): MfaSession<TUser> {
  if (!data?.access_token || !data.refresh_token || !data.user || !Number.isFinite(data.expires_in)) throw new Error("missing_mfa_session")
  return { ...data, expires_at: Math.round(now / 1000) + data.expires_in }
}
