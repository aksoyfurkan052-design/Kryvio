"use client"

import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Calculator, CheckCircle2, ChevronDown, RotateCcw, Save, Shield } from "lucide-react"
import { formatMetric, formatNumber, type BodyCompositionMeasurement, type ProductTruthSnapshot } from "@kryvio/core"
import { AccountHeader, AccountProfileSummary, AccountRow, AccountSection, BodyCompositionPanel, ProductState, Skeleton, bodyCompositionErrorMessage, ScreenSection, SectionHeader, createGoalSummary, createWeightSummary, getAccountCopy, getFoundationCopy, type BodyCompositionSaveInput } from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { calculateMacros, bmi, mifflinStJeor, preciseGoalCalories } from "@/lib/body"
import { localeNames, t } from "@/lib/i18n"
import { validateProfileDraft } from "@/lib/profileValidation"
import type { ActivityLevel, DietPreference, FitnessGoal, Sex } from "@/lib/types"
import { AllergySelector } from "@/components/profile/AllergySelector"

type DraftProfile = { name: string; age: number; sex: Sex; heightCm: number; weightKg: number; targetWeightKg: number; activityLevel: ActivityLevel; trainingExperienceMonths: number; goal: FitnessGoal; goalDetail: string; dietPreference: DietPreference; foodAllergies: string[] }
type BodySnapshot = NonNullable<ProductTruthSnapshot["bodyComposition"]>
type BodyResponse = { snapshot: BodySnapshot; measurements: BodyCompositionMeasurement[] }

function makeDraft(user: ReturnType<typeof useFitCore>["state"]["user"]): DraftProfile {
  return { name: user.name, age: user.age, sex: user.sex, heightCm: user.heightCm, weightKg: user.weightKg, targetWeightKg: user.targetWeightKg, activityLevel: user.activityLevel, trainingExperienceMonths: user.trainingExperienceMonths, goal: user.goal, goalDetail: user.goalDetail, dietPreference: user.dietPreference, foodAllergies: user.foodAllergies }
}

export function ProfileScreen() {
  const { state, dispatch, sync, reloadLiveData, session, signOut } = useFitCore()
  const searchParams = useSearchParams()
  const locale = state.settings.locale
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState<DraftProfile>(() => makeDraft(state.user))
  const [localNote, setLocalNote] = useState("")
  const [bodyData, setBodyData] = useState<BodyResponse | null>(null)
  const [bodyLoading, setBodyLoading] = useState(true)
  const [bodyBusy, setBodyBusy] = useState(false)
  const [bodyError, setBodyError] = useState("")

  const loadBodyComposition = useCallback(async () => {
    if (!session?.access_token) return
    setBodyLoading(true)
    setBodyError("")
    try {
      const response = await fetch("/api/body-composition", { headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => null)
      if (!response?.ok) { setBodyError(bodyCompositionErrorMessage(locale)); return }
      const payload = await response.json().catch(() => null) as BodyResponse | null
      if (!payload?.snapshot || !Array.isArray(payload.measurements)) { setBodyError(bodyCompositionErrorMessage(locale)); return }
      setBodyData(payload)
    } finally {
      setBodyLoading(false)
    }
  }, [locale, session?.access_token])

  useEffect(() => { if (!edit) setDraft(makeDraft(state.user)) }, [state.user, edit])
  useEffect(() => {
    if (searchParams.get("weight") !== "1") return
    setEdit(true)
    const timer = window.setTimeout(() => document.getElementById("profile-weight-input")?.focus(), 120)
    return () => window.clearTimeout(timer)
  }, [searchParams])
  useEffect(() => { void loadBodyComposition() }, [loadBodyComposition])

  const previewUser = useMemo(() => ({ ...state.user, ...draft }), [state.user, draft])
  const previewCalories = preciseGoalCalories(previewUser)
  const previewMacros = calculateMacros(previewUser, previewCalories)
  const accountCopy = getAccountCopy(locale)
  const foundationCopy = getFoundationCopy(locale)
  const weightSummary = useMemo(() => createWeightSummary({ locale, currentWeightKg: state.user.weightKg }), [locale, state.user.weightKg])
  const goalSummary = useMemo(() => createGoalSummary({ locale, goal: state.user.goal, targetWeightKg: state.user.targetWeightKg, userDetail: state.user.goalDetail }), [locale, state.user.goal, state.user.goalDetail, state.user.targetWeightKg])

  function update<K extends keyof DraftProfile>(key: K, value: DraftProfile[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setLocalNote("")
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocalNote("")
    if (validateProfileDraft(draft)) {
      setLocalNote(t(locale, "profileValidationError"))
      return
    }
    if (draft.weightKg !== state.user.weightKg && session?.access_token) {
      const response = await fetch("/api/body-weight", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ weightKg: draft.weightKg, measuredAt: new Date().toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna" }),
      }).catch(() => null)
      if (!response?.ok) {
        setLocalNote(response?.status === 403 ? t(locale, "bodyDataConsentRequired") : t(locale, "weightSaveFailed"))
        return
      }
    }
    dispatch({ type: "updateProfile", profile: draft })
    setLocalNote(t(locale, "profileSaved"))
    setEdit(false)
  }

  async function saveBodyComposition(input: BodyCompositionSaveInput) {
    if (!session?.access_token || bodyBusy) return
    setBodyBusy(true)
    setBodyError("")
    try {
      const response = await fetch("/api/body-composition", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(input),
      })
      if (!response.ok) throw new Error("body_save_failed")
      await loadBodyComposition()
    } catch {
      setBodyError(bodyCompositionErrorMessage(locale))
      throw new Error("body_save_failed")
    } finally {
      setBodyBusy(false)
    }
  }

  async function removeBodyComposition(measurement: BodyCompositionMeasurement) {
    if (!session?.access_token || bodyBusy) return
    setBodyBusy(true)
    setBodyError("")
    try {
      const response = await fetch(`/api/body-composition/${encodeURIComponent(measurement.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() },
      })
      if (!response.ok) throw new Error("body_remove_failed")
      await loadBodyComposition()
    } catch {
      setBodyError(bodyCompositionErrorMessage(locale))
    } finally {
      setBodyBusy(false)
    }
  }

  const syncLabel = sync.status === "saving" ? t(locale, "saving") : sync.status === "saved" ? t(locale, "saved") : sync.status === "error" ? t(locale, "syncError") : t(locale, "ready")
  const planLabel = `Kryvio ${state.user.plan === "ultra" ? "Ultra" : state.user.plan === "pro" ? "Pro" : "Free"}`

  return <AppShell title={t(locale, "profile")}><div className="mobile-page account-profile-page mx-auto max-w-5xl">
    <AccountHeader locale={locale} name={state.user.name} plan={state.user.plan} membershipHref="/premium" />
    <AccountProfileSummary locale={locale} weight={weightSummary} goal={goalSummary} onEdit={() => setEdit(true)} />

    <div className="profile-actions">
      {edit && <Button variant="secondary" onClick={() => setEdit(false)}>{t(locale, "close")}</Button>}
      <Button variant="ghost" onClick={() => void reloadLiveData()}><RotateCcw className="h-4 w-4" />{t(locale, "reload")}</Button>
      <span className="profile-sync"><CheckCircle2 aria-hidden="true" />{syncLabel}</span>
    </div>
    {localNote && <p className="profile-note" role="status" aria-live="polite">{localNote}</p>}

    {edit && <ScreenSection className="profile-editor" labelledBy="profile-edit-title">
      <SectionHeader id="profile-edit-title" eyebrow={t(locale, "profile")} title={t(locale, "bodyAndGoals")} />
      <form onSubmit={save} className="profile-form">
        <ProfileField label={t(locale, "name")}><Input value={draft.name} maxLength={80} autoComplete="name" onChange={(event) => update("name", event.target.value)} /></ProfileField>
        <ProfileField label={t(locale, "age")}><Input type="number" min={18} max={90} value={draft.age} onChange={(event) => update("age", Number(event.target.value))} /></ProfileField>
        <ProfileField label={t(locale, "sex")}><Select value={draft.sex} onChange={(event) => update("sex", event.target.value as Sex)}><option value="male">{t(locale, "male")}</option><option value="female">{t(locale, "female")}</option><option value="other">{t(locale, "other")}</option></Select></ProfileField>
        <ProfileField label={t(locale, "activity")}><Select value={draft.activityLevel} onChange={(event) => update("activityLevel", event.target.value as ActivityLevel)}><option value="low">{t(locale, "lowActivity")}</option><option value="medium">{t(locale, "mediumActivity")}</option><option value="high">{t(locale, "highActivity")}</option><option value="athlete">{t(locale, "athleteActivity")}</option></Select></ProfileField>
        <ProfileField label={`${t(locale, "height")} (cm)`}><Input type="number" min={120} max={230} step="0.1" value={draft.heightCm} onChange={(event) => update("heightCm", Number(event.target.value))} /></ProfileField>
        <ProfileField label={`${t(locale, "currentWeight")} (kg)`}><Input id="profile-weight-input" type="number" min={35} max={300} step="0.1" value={draft.weightKg} onChange={(event) => update("weightKg", Number(event.target.value))} /></ProfileField>
        <ProfileField label={`${t(locale, "targetWeight")} (kg)`}><Input type="number" min={35} max={300} step="0.1" value={draft.targetWeightKg} onChange={(event) => update("targetWeightKg", Number(event.target.value))} /></ProfileField>
        <ProfileField label={t(locale, "trainingExperience")}><Input type="number" min={0} max={600} value={draft.trainingExperienceMonths} onChange={(event) => update("trainingExperienceMonths", Number(event.target.value))} /></ProfileField>
        <ProfileField label={t(locale, "goal")}><Select value={draft.goal} onChange={(event) => update("goal", event.target.value as FitnessGoal)}><option value="Fettabbau">{t(locale, "fatLoss")}</option><option value="Muskelaufbau">{t(locale, "muscleGain")}</option><option value="Recomp">{t(locale, "recomp")}</option><option value="Performance">{t(locale, "performance")}</option><option value="Gewicht halten">{t(locale, "maintainWeight")}</option></Select></ProfileField>
        <ProfileField label={t(locale, "nutrition")}><Select value={draft.dietPreference} onChange={(event) => update("dietPreference", event.target.value as DietPreference)}><option value="normal">{t(locale, "dietNormal")}</option><option value="halal">{t(locale, "dietHalal")}</option><option value="vegetarian">{t(locale, "vegetarian")}</option><option value="vegan">{t(locale, "vegan")}</option><option value="highProtein">{t(locale, "highProtein")}</option><option value="custom">{t(locale, "customDiet")}</option></Select></ProfileField>
        <ProfileField label={t(locale, "goal")} wide><Input value={draft.goalDetail} maxLength={240} onChange={(event) => update("goalDetail", event.target.value)} /></ProfileField>
        <div className="sm:col-span-2"><AllergySelector locale={locale} value={draft.foodAllergies} onChange={(value) => update("foodAllergies", value)} /></div>
        <div className="profile-preview sm:col-span-2"><ProfileMetric label="BMI" value={formatNumber(bmi(previewUser), locale, { maximumFractionDigits: 1 })} /><ProfileMetric label={t(locale, "calories")} value={formatMetric(previewCalories, "kcal", locale)} /><ProfileMetric label={t(locale, "protein")} value={formatMetric(previewMacros.protein, "g", locale)} /><ProfileMetric label={t(locale, "fat")} value={formatMetric(previewMacros.fat, "g", locale)} /></div>
        <Button className="sm:col-span-2"><Save className="h-4 w-4" />{t(locale, "save")}</Button>
      </form>
    </ScreenSection>}

    <details className="profile-estimate-disclosure">
      <summary>{t(locale, "bodyEstimate")}</summary>
      <div><p>{t(locale, "bodyEstimateBody")}</p><div className="profile-estimates"><Estimate icon={<Calculator />} label="BMI" value={formatNumber(bmi(state.user), locale, { maximumFractionDigits: 1 })} /><Estimate icon={<Shield />} label={t(locale, "bmr")} value={formatMetric(mifflinStJeor(state.user), "kcal", locale)} /><Estimate icon={<Calculator />} label={t(locale, "targetCalories")} value={formatMetric(preciseGoalCalories(state.user), "kcal", locale)} /></div></div>
    </details>

    <AccountSection title={accountCopy.sections.profile}>
      <AccountRow icon="weight" label={accountCopy.rows.weightGoals} detail={accountCopy.rows.weightGoalsDetail} onClick={() => setEdit(true)} />
      <AccountRow icon="language" label={accountCopy.rows.unitsLanguage} detail={`${localeNames[locale]} · ${state.settings.weightUnit}`} href="/settings" />
    </AccountSection>

    <details className="account-body-composition-disclosure">
      <summary><span><strong>{accountCopy.rows.bodyComposition}</strong><small>{accountCopy.rows.bodyCompositionDetail}</small></span><ChevronDown aria-hidden="true" /></summary>
      <div className="account-body-composition-content">{bodyData
        ? <BodyCompositionPanel locale={locale} snapshot={bodyData.snapshot} history={bodyData.measurements} busy={bodyBusy || bodyLoading} error={bodyError} onSave={saveBodyComposition} onRemove={removeBodyComposition} />
        : bodyLoading ? <Skeleton lines={4} label={t(locale, "loading")} className="min-h-48" />
          : <ProductState kind="error" title={foundationCopy.states.error} body={bodyError || bodyCompositionErrorMessage(locale)} actionLabel={foundationCopy.actions.retry} onAction={() => void loadBodyComposition()} compact layout="inline" />}</div>
    </details>

    <AccountSection title={accountCopy.sections.membership}>
      <AccountRow icon="membership" label={accountCopy.rows.currentPlan} value={planLabel} href="/premium" />
      <AccountRow icon="membership" label={accountCopy.rows.managePlan} detail={accountCopy.rows.managePlanDetail} href="/premium" />
    </AccountSection>
    <AccountSection title={accountCopy.sections.healthData}>
      <AccountRow icon="devices" label={accountCopy.rows.devices} detail={accountCopy.rows.devicesDetail} href="/connect" />
      <AccountRow icon="healthInsights" label={accountCopy.rows.permissions} detail={accountCopy.rows.permissionsDetail} href="/settings?section=privacy" />
      <AccountRow icon="cloudBackup" label={accountCopy.rows.syncStatus} value={syncLabel} onClick={() => void reloadLiveData()} />
    </AccountSection>
    <AccountSection title={accountCopy.sections.privacySupport}>
      <AccountRow icon="export" label={accountCopy.rows.exportData} detail={accountCopy.rows.exportDataDetail} href="/settings?section=privacy" />
      <AccountRow icon="privacy" label={accountCopy.rows.deleteAccount} detail={accountCopy.rows.deleteAccountDetail} href="/settings?section=privacy" destructive />
      <AccountRow icon="support" label={accountCopy.rows.support} detail={accountCopy.rows.supportDetail} href="/support" />
      <AccountRow icon="dataSharing" label={accountCopy.rows.legal} detail={accountCopy.rows.legalDetail} href="/datenschutz" />
    </AccountSection>
    <AccountSection title={accountCopy.sections.more}>
      <AccountRow icon="supplements" label={accountCopy.rows.supplements} href="/supplements" />
      <AccountRow icon="feedback" label={accountCopy.rows.feedback} href="/feedback" />
      <AccountRow icon="community" label={accountCopy.rows.community} href="/community" />
    </AccountSection>
    <div className="profile-signout"><AccountRow icon="logout" label={accountCopy.rows.signOut} onClick={() => void signOut()} destructive /></div>
  </div></AppShell>
}

function ProfileField({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) { return <label className={wide ? "sm:col-span-2" : ""}><span>{label}</span>{children}</label> }
function ProfileMetric({ label, value }: { label: string; value: string }) { return <div><small>{label}</small><strong>{value}</strong></div> }
function Estimate({ icon, label, value }: { icon: ReactNode; label: string; value: string }) { return <article><span aria-hidden="true">{icon}</span><div><small>{label}</small><strong>{value}</strong></div></article> }
