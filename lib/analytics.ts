"use client"

import { track } from "@vercel/analytics"
import posthog from "posthog-js"
import type { DailyLoopEvent } from "@kryvio/core"
import { analyticsConsentGranted } from "@/lib/analyticsConsent"
import { sanitizeAnalyticsProperties, type AnalyticsPropertyValue } from "@/lib/analyticsPrivacy"

export type ProductEvent =
  | "daily_active"
  | "demo_started"
  | "demo_step_viewed"
  | "demo_completed"
  | "signup_started"
  | "signup_completed"
  | "login_succeeded"
  | "recovery_requested"
  | "confirmation_completed"
  | "password_updated"
  | "calibration_completed"
  | "checkin_completed"
  | "daily_decision_opened"
  | "daily_decision_started"
  | "daily_decision_completed"
  | "morning_briefing_viewed"
  | "morning_briefing_skipped"
  | "morning_briefing_completed"
  | "today_primary_action_opened"
  | "recommendation_explanation_opened"
  | "recovery_opened"
  | "recovery_driver_opened"
  | "signal_repair_opened"
  | "plan_updated_notice_viewed"
  | "prepared_by_kryvio_opened"
  | "evening_reflection"
  | "health_sync_succeeded"
  | "beta_review_viewed"
  | "beta_review_submitted"
  | "food_scan_started"
  | "food_scan_analyzed"
  | "food_scan_confirmed"
  | "barcode_detected"
  | "barcode_confirmed"
  | "workout_started"
  | "workout_completed"
  | "coach_prompt_sent"
  | "coach_proposal_created"
  | "coach_proposal_confirmed"
  | "coach_proposal_dismissed"
  | "weekly_review_viewed"
  | "share_card_created"
  | "share_card_shared"

export async function recordDailyFlowEvent(accessToken: string, input: { event: DailyLoopEvent; locale: "de" | "en" | "tr"; action?: "nutrition" | "training" | "recovery"; day?: number }) {
  if (!accessToken) return
  await fetch("/api/daily-loop/event", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}`, "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ ...input, platform: "web" }),
  }).catch(() => undefined)
}

export function captureProductEvent(event: ProductEvent, properties: Record<string, AnalyticsPropertyValue> = {}) {
  if (typeof window === "undefined" || !analyticsConsentGranted()) return
  const safe = sanitizeAnalyticsProperties(properties)
  track(event, safe)
  if (posthog.__loaded) posthog.capture(event, safe)
}

export function identifyProductUser(userId: string, properties: { locale?: string; plan?: string } = {}) {
  if (typeof window === "undefined" || !analyticsConsentGranted() || !posthog.__loaded) return
  posthog.identify(userId, sanitizeAnalyticsProperties(properties))
}

export function resetProductUser() {
  if (typeof window === "undefined" || !posthog.__loaded) return
  posthog.reset()
}
