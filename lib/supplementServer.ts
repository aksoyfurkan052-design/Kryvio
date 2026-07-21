import "server-only"

import { z } from "zod"
import { formatSupplementDose, normalizeSupplementDose, type SupplementLog, type SupplementRoutine, type SupplementToday } from "@kryvio/core"

export const supplementCreateSchema = z.object({
  id: z.string().uuid().optional(),
  templateKey: z.enum(["creatine", "vitamin_d", "protein_powder", "custom"]).default("custom"),
  name: z.string().trim().min(1).max(80),
  doseAmount: z.number().positive().max(100_000),
  doseUnit: z.enum(["mg", "g", "mcg"]),
  doseLabel: z.string().trim().max(40).optional(),
  reminderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  reminderEnabled: z.boolean().default(false),
  active: z.boolean().default(true),
  timezone: z.string().trim().min(1).max(64).default("Europe/Vienna"),
}).strict()

export const supplementUpdateSchema = supplementCreateSchema.partial().omit({ id: true }).refine((value) => Object.keys(value).length > 0)
export const supplementLogSchema = z.object({
  status: z.enum(["taken", "skipped"]),
  dateKey: z.string().date(),
  timezone: z.string().trim().min(1).max(64),
}).strict()

export function rowToSupplementRoutine(row: Record<string, unknown>): SupplementRoutine {
  const dose = normalizeSupplementDose(row.dose_amount, row.dose_unit) ?? legacyDose(row.dose_label)
  return {
    id: String(row.id),
    templateKey: row.template_key === "creatine" || row.template_key === "vitamin_d" || row.template_key === "protein_powder" ? row.template_key : "custom",
    name: String(row.name || ""),
    doseLabel: dose ? formatSupplementDose(dose.amount, dose.unit) : String(row.dose_label || ""),
    doseAmount: dose?.amount ?? null,
    doseUnit: dose?.unit ?? "mg",
    reminderTime: String(row.reminder_time || "15:00").slice(0, 5),
    reminderEnabled: Boolean(row.reminder_enabled),
    active: Boolean(row.active),
    timezone: String(row.timezone || "Europe/Vienna"),
    sortOrder: Number(row.sort_order || 0),
    createdAt: String(row.created_at || ""),
    updatedAt: String(row.updated_at || ""),
  }
}

function legacyDose(value: unknown) {
  const match = String(value ?? "").trim().match(/^(\d+(?:[.,]\d+)?)\s*(mg|g|mcg|µg)$/i)
  if (!match) return null
  const unit = match[2].toLocaleLowerCase() === "µg" ? "mcg" : match[2].toLocaleLowerCase()
  return normalizeSupplementDose(match[1], unit)
}

export function rowToSupplementLog(row: Record<string, unknown>): SupplementLog {
  return {
    id: String(row.id),
    routineId: String(row.routine_id),
    dateKey: String(row.date_key),
    status: row.status === "skipped" ? "skipped" : "taken",
    actedAt: String(row.acted_at || ""),
    timezone: String(row.timezone || "Europe/Vienna"),
  }
}

export function buildSupplementToday(routines: Record<string, unknown>[], logs: Record<string, unknown>[]): SupplementToday[] {
  const mappedLogs = logs.map(rowToSupplementLog)
  return routines.map((row) => {
    const routine = rowToSupplementRoutine(row)
    return { routine, log: mappedLogs.find((item) => item.routineId === routine.id) ?? null }
  })
}
