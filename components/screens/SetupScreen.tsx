"use client";

import { useEffect, useState } from "react";
import { Copy, Database, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { localeNames, locales } from "@/lib/i18n";
import { persistLocale, readStoredLocale } from "@/lib/localePreference";
import { getSupabaseEnv } from "@/lib/supabaseClient";
import type { Locale } from "@/lib/types";

const envNames = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SITE_URL",
];

const copy: Record<
  Locale,
  {
    title: string;
    body: string;
    connected: string;
    missing: string;
    database: string;
    secure: string;
    create: string;
    login: string;
    steps: Array<{ title: string; body: string }>;
  }
> = {
  de: {
    title: "Verbindung einrichten",
    body: "Kryvio startet nur mit einer echten Supabase-Verbindung. Fehlende Umgebungsvariablen führen sauber zu dieser Seite.",
    connected: "Verbunden",
    missing: "Fehlt",
    database: "Schema anwenden",
    secure: "RLS pro Nutzer",
    create: "Account erstellen",
    login: "Anmelden",
    steps: [
      {
        title: "1. Supabase-Schema",
        body: "Wende die versionierten Migrationen an. Die V29-Tabellen und RLS-Regeln sind additiv.",
      },
      {
        title: "2. Vercel-Variablen",
        body: "Lege die unten genannten Variablen für Preview und Production an. Verwende nur den Publishable Key, niemals service_role.",
      },
      {
        title: "3. Neu deployen",
        body: "Starte nach Änderungen einen neuen Deploy und prüfe anschließend Registrierung, Login und Heute.",
      },
    ],
  },
  en: {
    title: "Configure connection",
    body: "Kryvio starts only with a real Supabase connection. Missing environment variables route cleanly to this page.",
    connected: "Connected",
    missing: "Missing",
    database: "Apply schema",
    secure: "RLS per user",
    create: "Create account",
    login: "Sign in",
    steps: [
      {
        title: "1. Supabase schema",
        body: "Apply the versioned migrations. The V29 tables and RLS rules are additive.",
      },
      {
        title: "2. Vercel variables",
        body: "Add the variables below for Preview and Production. Use only the publishable key, never service_role.",
      },
      {
        title: "3. Redeploy",
        body: "Create a new deployment after changes, then verify registration, login and Today.",
      },
    ],
  },
  tr: {
    title: "Bağlantıyı yapılandır",
    body: "Kryvio yalnızca gerçek bir Supabase bağlantısıyla açılır. Eksik ortam değişkenleri bu sayfada açıkça gösterilir.",
    connected: "Bağlı",
    missing: "Eksik",
    database: "Şemayı uygula",
    secure: "Kullanıcı bazlı RLS",
    create: "Hesap oluştur",
    login: "Giriş yap",
    steps: [
      {
        title: "1. Supabase şeması",
        body: "Sürümlü migration dosyalarını uygula. V29 tabloları ve RLS kuralları eklemelidir.",
      },
      {
        title: "2. Vercel değişkenleri",
        body: "Aşağıdaki değişkenleri Preview ve Production için ekle. Yalnızca publishable key kullan, service_role kullanma.",
      },
      {
        title: "3. Yeniden deploy et",
        body: "Değişikliklerden sonra yeni deploy oluştur; kayıt, giriş ve Bugün akışını kontrol et.",
      },
    ],
  },
};

export function SetupScreen() {
  const env = getSupabaseEnv();
  const [locale, setLocale] = useState<Locale>("en");
  useEffect(() => {
    const stored = readStoredLocale();
    setLocale(stored);
    persistLocale(stored);
  }, []);
  const c = copy[locale];
  function updateLocale(next: Locale) {
    setLocale(next);
    persistLocale(next);
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white">
      <div className="noise-layer" />
      <div className="relative z-10 mx-auto max-w-5xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <select
            aria-label="Language"
            value={locale}
            onChange={(event) => updateLocale(event.target.value as Locale)}
            className="h-10 rounded-lg border border-white/10 bg-black/40 px-3 text-xs font-bold text-white/65 outline-none"
          >
            {locales.map((item) => (
              <option key={item} value={item}>
                {localeNames[item]}
              </option>
            ))}
          </select>
        </div>
        <Card className="p-6 sm:p-8" glow={env.ready ? "green" : "gold"}>
          <p className="premium-kicker text-core-cyan">Kryvio V29</p>
          <h1 className="mt-3 text-4xl font-black sm:text-6xl">{c.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/55">
            {c.body}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Status
              icon={KeyRound}
              label="Environment"
              value={env.ready ? c.connected : c.missing}
              ok={env.ready}
            />
            <Status
              icon={Database}
              label="Database"
              value={c.database}
              ok={env.ready}
            />
            <Status
              icon={ShieldCheck}
              label="Security"
              value={c.secure}
              ok={env.ready}
            />
          </div>
          {env.ready && (
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="/register">{c.create}</Button>
              <Button href="/login" variant="secondary">
                {c.login}
              </Button>
            </div>
          )}
        </Card>
        <section className="grid gap-4 md:grid-cols-3">
          {c.steps.map((step) => (
            <Card key={step.title} className="p-5">
              <h2 className="text-lg font-black">{step.title}</h2>
              <p className="mt-3 text-sm leading-6 text-white/50">
                {step.body}
              </p>
            </Card>
          ))}
        </section>
        <Card className="p-5">
          <p className="premium-kicker">Environment</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {envNames.map((name) => (
              <CopyBox key={name} value={name} />
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
}

function CopyBox({ value }: { value: string }) {
  return (
    <button
      onClick={() => navigator.clipboard?.writeText(value)}
      className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/35 p-3 text-left text-[0.68rem] font-bold text-white/55"
    >
      <code className="break-all">{value}</code>
      <Copy className="h-4 w-4 shrink-0 text-core-cyan" />
    </button>
  );
}
function Status({
  icon: Icon,
  label,
  value,
  ok,
}: {
  icon: typeof KeyRound;
  label: string;
  value: string;
  ok: boolean;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
      <Icon
        className={ok ? "h-5 w-5 text-core-green" : "h-5 w-5 text-core-gold"}
      />
      <p className="mt-4 premium-kicker">{label}</p>
      <p className="mt-2 text-lg font-black">{value}</p>
    </div>
  );
}
