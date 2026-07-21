"use client"

import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Calculator, CheckCircle2, RotateCcw, Save, Shield } from "lucide-react"
import { formatMetric, formatNumber } from "@kryvio/core"
import { KryvioSystemIcon, ScreenSection, SectionHeader, StatusChip, type KryvioSystemIconName } from "@kryvio/product-ui"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/Button"
import { Input, Select } from "@/components/ui/Input"
import { useFitCore } from "@/components/providers/FitCoreProvider"
import { calculateMacros, bmi, mifflinStJeor, preciseGoalCalories } from "@/lib/body"
import { getLevelInfo } from "@/lib/gamification"
import { t } from "@/lib/i18n"
import { validateProfileDraft } from "@/lib/profileValidation"
import type { ActivityLevel, DietPreference, FitnessGoal, Sex } from "@/lib/types"
import { AllergySelector } from "@/components/profile/AllergySelector"

type DraftProfile = { name: string; age: number; sex: Sex; heightCm: number; weightKg: number; targetWeightKg: number; activityLevel: ActivityLevel; trainingExperienceMonths: number; goal: FitnessGoal; goalDetail: string; dietPreference: DietPreference; foodAllergies: string[] }

function makeDraft(user: ReturnType<typeof useFitCore>["state"]["user"]): DraftProfile {
  return { name: user.name, age: user.age, sex: user.sex, heightCm: user.heightCm, weightKg: user.weightKg, targetWeightKg: user.targetWeightKg, activityLevel: user.activityLevel, trainingExperienceMonths: user.trainingExperienceMonths, goal: user.goal, goalDetail: user.goalDetail, dietPreference: user.dietPreference, foodAllergies: user.foodAllergies }
}

export function ProfileScreen() {
  const { state, dispatch, sync, reloadLiveData, session, signOut } = useFitCore()
  const searchParams = useSearchParams()
  const locale = state.settings.locale
  const info = getLevelInfo(state.user)
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState<DraftProfile>(() => makeDraft(state.user))
  const [localNote, setLocalNote] = useState("")

  useEffect(() => { if (!edit) setDraft(makeDraft(state.user)) }, [state.user, edit])
  useEffect(() => {
    if (searchParams.get("weight") !== "1") return
    setEdit(true)
    const timer = window.setTimeout(() => document.getElementById("profile-weight-input")?.focus(), 120)
    return () => window.clearTimeout(timer)
  }, [searchParams])

  const previewUser = useMemo(() => ({ ...state.user, ...draft }), [state.user, draft])
  const previewCalories = preciseGoalCalories(previewUser)
  const previewMacros = calculateMacros(previewUser, previewCalories)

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
        setLocalNote(response?.status === 403
          ? locale === "de" ? "Aktiviere zuerst die Einwilligung für Körperdaten." : locale === "tr" ? "Önce vücut verileri için izni etkinleştir." : "Enable body-data consent first."
          : locale === "de" ? "Die Gewichtsmessung konnte nicht gespeichert werden." : locale === "tr" ? "Kilo ölçümü kaydedilemedi." : "The weight measurement could not be saved.")
        return
      }
    }
    dispatch({ type: "updateProfile", profile: draft })
    setLocalNote(t(locale, "profileSaved"))
    setEdit(false)
  }

  const syncLabel = sync.status === "saving" ? t(locale, "saving") : sync.status === "saved" ? t(locale, "saved") : sync.status === "error" ? t(locale, "syncError") : t(locale, "ready")
  const planTone = state.user.plan === "ultra" ? "ultra" : state.user.plan === "pro" ? "info" : "neutral"

  return <AppShell title={t(locale, "profile")}><div className="mobile-page mx-auto max-w-5xl space-y-8">
    <header className="profile-identity">
      <div className="profile-avatar" aria-hidden="true">{state.user.name.trim().charAt(0).toUpperCase() || "K"}</div>
      <div className="min-w-0 flex-1"><p>{t(locale, "profile")}</p><h1>{state.user.name}</h1><span>{t(locale, "level")} {info.level} · {info.rank}</span></div>
      <StatusChip tone={planTone}>{state.user.plan.toUpperCase()}</StatusChip>
    </header>

    <section className="profile-summary" aria-label={t(locale, "bodyAndGoals")}>
      <ProfileMetric label={t(locale, "weight")} value={formatMetric(state.user.weightKg, "kg", locale, { maximumFractionDigits: 1 })} />
      <ProfileMetric label={t(locale, "goal")} value={formatMetric(state.user.targetWeightKg, "kg", locale, { maximumFractionDigits: 1 })} />
      <ProfileMetric label={t(locale, "streak")} value={`${formatNumber(state.user.streak, locale)}×`} />
    </section>

    <div className="profile-actions">
      <Button variant="secondary" onClick={() => setEdit((value) => !value)}>{edit ? t(locale, "close") : t(locale, "editProfile")}</Button>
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

    <ScreenSection labelledBy="profile-estimates-title">
      <SectionHeader id="profile-estimates-title" eyebrow={t(locale, "bodyEstimate")} title={t(locale, "bodyAndGoals")} detail={t(locale, "bodyEstimateBody")} />
      <div className="profile-estimates"><Estimate icon={<Calculator />} label="BMI" value={formatNumber(bmi(state.user), locale, { maximumFractionDigits: 1 })} /><Estimate icon={<Shield />} label={t(locale, "bmr")} value={formatMetric(mifflinStJeor(state.user), "kcal", locale)} /><Estimate icon={<Calculator />} label={t(locale, "targetCalories")} value={formatMetric(preciseGoalCalories(state.user), "kcal", locale)} /></div>
    </ScreenSection>

    <ScreenSection labelledBy="profile-account-title">
      <SectionHeader id="profile-account-title" eyebrow={t(locale, "account")} title={t(locale, "accountAndPrivacy")} />
      <nav className="profile-account-list" aria-label={t(locale, "accountAndPrivacy")}><AccountLink href="/connect" icon="devices" label={t(locale, "devices")} /><AccountLink href="/supplements" icon="supplements" label={t(locale, "supplements")} /><AccountLink href="/premium" icon="membership" label={t(locale, "premium")} /><AccountLink href="/feedback" icon="feedback" label={t(locale, "feedback")} /><AccountLink href="/settings" icon="profile" label={t(locale, "settings")} /><AccountLink href="/datenschutz" icon="privacy" label={t(locale, "privacy")} /><AccountLink href="/agb" icon="dataSharing" label={t(locale, "terms")} /></nav>
      <button type="button" onClick={() => void signOut()} className="profile-logout"><KryvioSystemIcon name="logout" size={21} />{t(locale, "logout")}</button>
    </ScreenSection>
  </div></AppShell>
}

function ProfileField({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) { return <label className={wide ? "sm:col-span-2" : ""}><span>{label}</span>{children}</label> }
function ProfileMetric({ label, value }: { label: string; value: string }) { return <div><small>{label}</small><strong>{value}</strong></div> }
function Estimate({ icon, label, value }: { icon: ReactNode; label: string; value: string }) { return <article><span aria-hidden="true">{icon}</span><div><small>{label}</small><strong>{value}</strong></div></article> }
function AccountLink({ href, icon, label }: { href: string; icon: KryvioSystemIconName; label: string }) { return <a href={href}><KryvioSystemIcon name={icon} size={26} /><span>{label}</span><span aria-hidden="true">›</span></a> }
