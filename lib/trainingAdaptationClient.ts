"use client"

import type { Session } from "@supabase/supabase-js"
import type { PostWorkoutFeedback, PostWorkoutReview, TrainingAdaptationEvent } from "@kryvio/core"
import { timeZoneHeaders } from "@/lib/utils"

export type WebPostWorkoutReviewRequest = {
  workoutId: string
  planId: string
  planVersion: number
  sessionId: string
  feedback: PostWorkoutFeedback
}

export async function previewWebPostWorkoutReview(session: Session, request: WebPostWorkoutReviewRequest) {
  return requestJson<{ review: PostWorkoutReview; reviewVersion: string }>(session, "/api/training/post-workout", { method: "POST", body: request })
}

export async function resolveWebPostWorkoutReview(session: Session, request: WebPostWorkoutReviewRequest & { reviewVersion: string; resolution: "accepted" | "rejected" | "recorded" }, requestId: string = crypto.randomUUID()) {
  return requestJson<{ event: TrainingAdaptationEvent }>(session, "/api/training/post-workout/resolve", { method: "POST", requestId, body: request })
}

export async function loadWebTrainingAdaptations(session: Session, query: { planVersion: number; sessionId: string }) {
  const parameters = new URLSearchParams({ planVersion: String(query.planVersion), sessionId: query.sessionId })
  const result = await requestJson<{ events: TrainingAdaptationEvent[] }>(session, `/api/training/adaptations?${parameters}`, { method: "GET" })
  return result.events
}

export async function revertWebTrainingAdaptation(session: Session, eventId: string, requestId: string = crypto.randomUUID()) {
  return requestJson<{ event: TrainingAdaptationEvent }>(session, `/api/training/adaptations/${encodeURIComponent(eventId)}/revert`, { method: "POST", requestId, body: {} })
}

async function requestJson<T>(session: Session, path: string, options: { method: "GET" | "POST"; requestId?: string; body?: unknown }): Promise<T> {
  const response = await fetch(path, {
    method: options.method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(options.requestId ? { "Idempotency-Key": options.requestId } : {}),
      ...timeZoneHeaders(),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload) throw new Error(typeof payload?.error === "string" ? payload.error : "training_adaptation_request_failed")
  return payload as T
}
