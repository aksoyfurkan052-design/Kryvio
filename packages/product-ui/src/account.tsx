"use client"

import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import type { ProductLocale, ProductPlan } from "@kryvio/core"
import { KryvioSystemIcon, type KryvioSystemIconName } from "./system-icons"
import { accountPlanName, getAccountCopy, type GoalSummaryViewModel, type WeightSummaryViewModel } from "./account-view"

export * from "./account-view"

export function AccountHeader({ locale, name, plan, membershipHref, onMembership }: {
  locale: ProductLocale
  name?: string | null
  plan: ProductPlan
  membershipHref?: string
  onMembership?: () => void
}) {
  const c = getAccountCopy(locale)
  const displayName = String(name ?? "").trim() || c.profile
  const planText = `${c.currentPlan} · Kryvio ${accountPlanName(plan)}`
  const control = <><KryvioSystemIcon name="membership" size={22} /><ChevronRight aria-hidden="true" /></>
  return <header className="kui-account-header">
    <span className="kui-account-avatar" aria-hidden="true">{displayName.slice(0, 1).toLocaleUpperCase(locale)}</span>
    <div><small>{c.account}</small><h1>{displayName}</h1><p>{planText}</p></div>
    {membershipHref
      ? <a href={membershipHref} aria-label={c.openMembership}>{control}</a>
      : onMembership ? <button type="button" aria-label={c.openMembership} onClick={onMembership}>{control}</button> : null}
  </header>
}

export function AccountProfileSummary({ locale, weight, goal, onEdit }: {
  locale: ProductLocale
  weight: WeightSummaryViewModel
  goal: GoalSummaryViewModel
  onEdit?: () => void
}) {
  const c = getAccountCopy(locale)
  return <section className="kui-account-profile-summary" aria-labelledby="kui-account-profile-summary-title">
    <header><h2 id="kui-account-profile-summary-title">{c.bodyAndGoals}</h2>{onEdit && <button type="button" onClick={onEdit}>{c.edit}</button>}</header>
    <div>
      <article><small>{c.weight}</small><strong>{weight.value}</strong><p>{weight.detail}</p></article>
      <article><small>{c.goal}</small><strong>{goal.value}</strong><p>{goal.target}</p>{goal.userDetail && <span>{goal.userDetail}</span>}</article>
    </div>
  </section>
}

export function AccountSection({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return <section className={`kui-account-section ${className}`.trim()}><h2>{title}</h2><div>{children}</div></section>
}

export function AccountRow({ icon, label, detail, value, href, onClick, destructive = false, disabled = false }: {
  icon: KryvioSystemIconName
  label: string
  detail?: string
  value?: string
  href?: string
  onClick?: () => void
  destructive?: boolean
  disabled?: boolean
}) {
  const className = `kui-account-row${destructive ? " is-destructive" : ""}`
  const content = <><span className="kui-account-row-icon" aria-hidden="true"><KryvioSystemIcon name={icon} size={23} /></span><span className="kui-account-row-copy"><strong>{label}</strong>{detail && <small>{detail}</small>}</span>{value && <span className="kui-account-row-value">{value}</span>}{(href || onClick) && <ChevronRight className="kui-account-row-arrow" aria-hidden="true" />}</>
  if (href) return <a className={className} href={href}>{content}</a>
  if (onClick) return <button className={className} type="button" disabled={disabled} onClick={onClick}>{content}</button>
  return <div className={className}>{content}</div>
}
