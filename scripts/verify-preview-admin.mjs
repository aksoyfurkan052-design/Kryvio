import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { createClient } from "@supabase/supabase-js"

const root = resolve(import.meta.dirname, "..")
const qa = parseEnv(await readFile(resolve(root, ".env.qa.local"), "utf8"))
const expected = required(qa, "KRYVIO_EXPECTED_PREVIEW_PROJECT_REF")
const url = required(process.env, "NEXT_PUBLIC_SUPABASE_URL")
const serviceKey = required(process.env, "SUPABASE_SERVICE_ROLE_KEY")
const email = required(qa, "KRYVIO_QA_A_EMAIL").trim().toLowerCase()
const emailB = required(qa, "KRYVIO_QA_B_EMAIL").trim().toLowerCase()
const checkInDay = process.argv[2] || null
if (checkInDay && !/^\d{4}-\d{2}-\d{2}$/.test(checkInDay)) {
  throw new Error("invalid_check_in_day")
}

if (new URL(url).hostname.split(".")[0] !== expected) {
  throw new Error("BLOCKED_TARGET_IS_NOT_CONFIRMED_PREVIEW")
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const { data, error } = await admin
  .from("beta_invites")
  .select("status,accepted_by")
  .eq("email_normalized", email)
  .maybeSingle()
const { data: dataB, error: errorB } = await admin
  .from("beta_invites")
  .select("status,accepted_by")
  .eq("email_normalized", emailB)
  .maybeSingle()
const checkInResult = checkInDay && data?.accepted_by
  ? await admin
      .from("daily_checkins")
      .select("id", { count: "exact", head: true })
      .eq("user_id", data.accepted_by)
      .eq("date_key", checkInDay)
  : null
const checkInResultB = checkInDay && dataB?.accepted_by
  ? await admin
      .from("daily_checkins")
      .select("id", { count: "exact", head: true })
      .eq("user_id", dataB.accepted_by)
      .eq("date_key", checkInDay)
  : null

console.log(JSON.stringify({
  target: "PREVIEW_CONFIRMED",
  adminAuthenticated: !error,
  invitePresent: Boolean(data),
  inviteAccepted: Boolean(data?.accepted_by),
  inviteStatus: data?.status || null,
  errorCode: error?.code || null,
  checkInDayVerified: checkInDay ? !checkInResult?.error : null,
  checkInRowsForDay: checkInResult?.count ?? null,
  accountBInvitePresent: Boolean(dataB),
  accountBInviteAccepted: Boolean(dataB?.accepted_by),
  accountBInviteStatus: dataB?.status || null,
  accountBErrorCode: errorB?.code || null,
  accountBCheckInDayVerified: checkInDay ? !checkInResultB?.error : null,
  accountBCheckInRowsForDay: checkInResultB?.count ?? null,
}, null, 2))

if (
  error
  || errorB
  || !data
  || !dataB
  || checkInResult?.error
  || checkInResultB?.error
  || (checkInDay && (checkInResult?.count ?? 0) + (checkInResultB?.count ?? 0) < 1)
) {
  process.exitCode = 1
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
      && ((value.startsWith("\"") && value.endsWith("\""))
        || (value.startsWith("'") && value.endsWith("'")))
    ) value = value.slice(1, -1)
    values[key] = value.replace(/\\n/g, "\n")
  }
  return values
}

function required(values, key) {
  const value = String(values[key] || "").trim()
  if (!value) throw new Error(`preview_setting_missing:${key}`)
  return value
}
