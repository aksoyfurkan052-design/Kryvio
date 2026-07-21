"use client";

import {
  Bot,
  CheckCircle2,
  CreditCard,
  Database,
  Rocket,
  Smartphone,
  Watch,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { useFitCore } from "@/components/providers/FitCoreProvider";
import type { Locale } from "@/lib/types";

const copy: Record<
  Locale,
  {
    page: string;
    title: string;
    body: string;
    ready: string;
    next: string;
    later: string;
    checklist: string;
    steps: Array<{
      title: string;
      body: string;
      status: "ready" | "next" | "later";
    }>;
    checks: string[];
  }
> = {
  de: {
    page: "Release-Status",
    title: "V29 Adaptive Recovery",
    body: "Recovery Engine, Premium-Kochbuch, Stripe-Schnittstellen und der gebündelte Native-Client sind produktionsbereit. Externe Store- und Payment-Secrets bleiben separat.",
    ready: "Bereit",
    next: "Als Nächstes",
    later: "Spätere Phase",
    checklist: "Produktprüfung",
    steps: [
      {
        title: "Supabase-Datenmodell",
        body: "Daily Check-ins, Daily Decisions und Coach-Vorschläge mit RLS und Nutzerisolation.",
        status: "ready",
      },
      {
        title: "AI-Kernabläufe",
        body: "Food Scan und Coach liefern strukturierte Ergebnisse mit Fallbacks und Bestätigung.",
        status: "ready",
      },
      {
        title: "Vercel Release",
        body: "Preview prüfen, danach denselben Build in Production übernehmen.",
        status: "ready",
      },
      {
        title: "Stripe",
        body: "Checkout, Portal, Webhooks und serverseitige Entitlements sind implementiert. Aktivierung benötigt Stripe-Secrets.",
        status: "next",
      },
      {
        title: "Native Geräte",
        body: "Capacitor 8 mit HealthKit und Health Connect ist als Read-only Native-Client gebündelt.",
        status: "ready",
      },
    ],
    checks: [
      "Kalibrierung bis zum ersten Heute-Plan",
      "Check-in aktualisiert die Tagesentscheidung",
      "Food Scan wird vor dem Speichern bearbeitet",
      "Workout läuft Satz für Satz",
      "Coach ändert nichts ohne Bestätigung",
      "DE, EN und TR auf Mobil und Desktop",
    ],
  },
  en: {
    page: "Release status",
    title: "V29 Adaptive Recovery",
    body: "The recovery engine, premium cookbook, Stripe interfaces and bundled native client are production-ready. External store and payment secrets remain separate.",
    ready: "Ready",
    next: "Next",
    later: "Later phase",
    checklist: "Product verification",
    steps: [
      {
        title: "Supabase data model",
        body: "Daily check-ins, daily decisions and coach proposals with RLS and user isolation.",
        status: "ready",
      },
      {
        title: "AI core flows",
        body: "Food Scan and Coach return structured results with fallbacks and confirmation.",
        status: "ready",
      },
      {
        title: "Vercel release",
        body: "Verify Preview, then promote the same build to Production.",
        status: "ready",
      },
      {
        title: "Stripe",
        body: "Checkout, portal, webhooks and server-side entitlements are implemented. Activation requires Stripe secrets.",
        status: "next",
      },
      {
        title: "Native devices",
        body: "Capacitor 8 with HealthKit and Health Connect is bundled as a read-only native client.",
        status: "ready",
      },
    ],
    checks: [
      "Calibration through the first Today plan",
      "Check-in updates the daily decision",
      "Food Scan is editable before saving",
      "Workout runs set by set",
      "Coach changes nothing without confirmation",
      "DE, EN and TR on mobile and desktop",
    ],
  },
  tr: {
    page: "Yayın durumu",
    title: "V29 Adaptive Recovery",
    body: "Recovery motoru, premium yemek kitabı, Stripe arayüzleri ve paketlenmiş native istemci production için hazır. Harici mağaza ve ödeme secret değerleri ayrıdır.",
    ready: "Hazır",
    next: "Sıradaki",
    later: "Sonraki aşama",
    checklist: "Ürün kontrolü",
    steps: [
      {
        title: "Supabase veri modeli",
        body: "RLS ve kullanıcı izolasyonuyla günlük check-in, günlük karar ve koç önerileri.",
        status: "ready",
      },
      {
        title: "AI çekirdek akışları",
        body: "Food Scan ve Koç, fallback ve onay içeren yapılandırılmış sonuçlar döndürür.",
        status: "ready",
      },
      {
        title: "Vercel yayını",
        body: "Preview'ı kontrol et, ardından aynı build'i Production'a taşı.",
        status: "ready",
      },
      {
        title: "Stripe",
        body: "Checkout, portal, webhook ve sunucu tarafı yetkiler hazırdır. Etkinleştirme Stripe secret değerlerini gerektirir.",
        status: "next",
      },
      {
        title: "Yerel cihazlar",
        body: "Capacitor 8, HealthKit ve Health Connect ile salt okunur native istemci olarak paketlendi.",
        status: "ready",
      },
    ],
    checks: [
      "Kalibrasyondan ilk Bugün planına kadar",
      "Check-in günlük kararı güncelliyor",
      "Food Scan kayıttan önce düzenleniyor",
      "Antrenman set set ilerliyor",
      "Koç onaysız değişiklik yapmıyor",
      "Mobil ve masaüstünde DE, EN ve TR",
    ],
  },
};

const icons = [Database, Bot, Rocket, CreditCard, Watch];

export function LaunchScreen() {
  const { state } = useFitCore();
  const c = copy[state.settings.locale];
  return (
    <AppShell title={c.page}>
      <div className="mx-auto max-w-6xl space-y-4">
        <Card className="p-6 sm:p-8" glow="cyan">
          <p className="premium-kicker text-core-cyan">{c.page}</p>
          <h1 className="mt-3 text-4xl font-black sm:text-6xl">{c.title}</h1>
          <p className="mt-4 max-w-3xl text-sm font-medium leading-6 text-white/52">
            {c.body}
          </p>
        </Card>
        <section className="grid gap-3 lg:grid-cols-5">
          {c.steps.map((step, index) => {
            const Icon = icons[index];
            return (
              <div
                key={step.title}
                className="rounded-lg border border-white/10 bg-white/[0.03] p-4"
              >
                <Icon className="h-5 w-5 text-core-cyan" />
                <p className="mt-4 premium-kicker">
                  {step.status === "ready"
                    ? c.ready
                    : step.status === "next"
                      ? c.next
                      : c.later}
                </p>
                <h2 className="mt-2 text-lg font-black">{step.title}</h2>
                <p className="mt-2 text-xs font-medium leading-5 text-white/42">
                  {step.body}
                </p>
              </div>
            );
          })}
        </section>
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-core-green" />
            <p className="premium-kicker">{c.checklist}</p>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {c.checks.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2 rounded-lg border border-white/10 bg-black/20 p-3 text-sm font-medium text-white/58"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-core-green" />
                {item}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
