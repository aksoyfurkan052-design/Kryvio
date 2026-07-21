"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Clock3,
  HeartPulse,
  LockKeyhole,
  Sparkles,
  Utensils,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { resolveProductCapabilities } from "@kryvio/core";
import { PersonalCookbook } from "@/components/nutrition/PersonalCookbook";
import { useFitCore } from "@/components/providers/FitCoreProvider";
import { getRecipePreviews } from "@/lib/recipeCatalog";
import { todayKey } from "@/lib/utils";
import type {
  Entitlement,
  Locale,
  RecipeDetail,
  RecipePreview,
  RecipeTag,
} from "@/lib/types";

const copy = {
  de: {
    eyebrow: "Kryvio Kochbuch",
    title: "Essen, das zu deinem Plan passt.",
    body: "30 kuratierte Rezepte mit berechneten Makros. Bilder sind illustrativ.",
    upgrade: "Pro freischalten",
    locked: "Rezeptdetails mit Pro",
    loading: "Rezept wird geladen",
    error: "Rezept konnte nicht geladen werden.",
    ingredients: "Zutaten",
    steps: "Zubereitung",
    serving: "pro Portion",
    servings: "Portionen",
    illustration: "Illustrative Darstellung",
    retry: "Erneut versuchen",
    included: "Zutaten, Makros und Schritte sind in Pro enthalten.",
    save: "Favorit speichern",
    saved: "Favorit entfernen",
    curated: "Kryvio Auswahl",
    personal: "Meine Rezepte",
    fuelEyebrow: "Recovery Fuel",
    fuelBody: "Kryvio passt diese Mahlzeit an deinen aktuellen Körperzustand und Tagesplan an.",
    proteinOpen: "g Protein offen",
    trainingMatch: "Passend zum heutigen Training",
    recoveryMatch: "Unterstützt deinen Recovery-Fokus",
    planMatch: "Passt zu deinem heutigen Plan",
    open: "Rezept öffnen",
    macrosLocked: "Makros mit Pro",
  },
  en: {
    eyebrow: "Kryvio Cookbook",
    title: "Food that fits your plan.",
    body: "30 curated recipes with calculated macros. Images are illustrative.",
    upgrade: "Unlock Pro",
    locked: "Recipe details with Pro",
    loading: "Loading recipe",
    error: "The recipe could not be loaded.",
    ingredients: "Ingredients",
    steps: "Method",
    serving: "per serving",
    servings: "servings",
    illustration: "Illustrative image",
    retry: "Try again",
    included: "Ingredients, macros and steps are included in Pro.",
    save: "Save favorite",
    saved: "Remove favorite",
    curated: "Kryvio selection",
    personal: "My recipes",
    fuelEyebrow: "Recovery Fuel",
    fuelBody: "Kryvio matches this meal to your current body state and daily plan.",
    proteinOpen: "g protein remaining",
    trainingMatch: "Matched to today's training",
    recoveryMatch: "Supports your recovery focus",
    planMatch: "Fits today's plan",
    open: "Open recipe",
    macrosLocked: "Macros with Pro",
  },
  tr: {
    eyebrow: "Kryvio Yemek Kitabı",
    title: "Planına uygun yemekler.",
    body: "Hesaplanmış makrolara sahip 30 seçkin tarif. Görseller temsilidir.",
    upgrade: "Pro'yu aç",
    locked: "Tarif detayları Pro ile",
    loading: "Tarif yükleniyor",
    error: "Tarif yüklenemedi.",
    ingredients: "Malzemeler",
    steps: "Hazırlama",
    serving: "porsiyon başına",
    servings: "porsiyon",
    illustration: "Temsili görsel",
    retry: "Tekrar dene",
    included: "Malzemeler, makrolar ve adımlar Pro'ya dahildir.",
    save: "Favoriye ekle",
    saved: "Favoriden çıkar",
    curated: "Kryvio seçkisi",
    personal: "Tariflerim",
    fuelEyebrow: "Toparlanma Yakıtı",
    fuelBody: "Kryvio bu öğünü güncel vücut durumuna ve günlük planına göre eşleştirir.",
    proteinOpen: "g protein kaldı",
    trainingMatch: "Bugünkü antrenmana uygun",
    recoveryMatch: "Toparlanma odağını destekler",
    planMatch: "Bugünkü planına uygun",
    open: "Tarifi aç",
    macrosLocked: "Makrolar Pro ile",
  },
} as const;

const tagCopy: Record<Locale, Record<RecipeTag, string>> = {
  de: {
    high_protein: "Proteinreich",
    quick: "Schnell",
    vegetarian: "Vegetarisch",
    vegan: "Vegan",
    halal: "Halal",
    recovery: "Recovery",
    meal_prep: "Meal Prep",
  },
  en: {
    high_protein: "High protein",
    quick: "Quick",
    vegetarian: "Vegetarian",
    vegan: "Vegan",
    halal: "Halal",
    recovery: "Recovery",
    meal_prep: "Meal prep",
  },
  tr: {
    high_protein: "Yüksek protein",
    quick: "Hızlı",
    vegetarian: "Vejetaryen",
    vegan: "Vegan",
    halal: "Helal",
    recovery: "Toparlanma",
    meal_prep: "Öğün hazırlığı",
  },
};

export function Cookbook() {
  const { state, session, stats, targets } = useFitCore();
  const locale = state.settings.locale;
  const c = copy[locale];
  const fallback = useMemo(
    () => getRecipePreviews(locale, state.user.plan),
    [locale, state.user.plan],
  );
  const [recipes, setRecipes] = useState<RecipePreview[]>(fallback);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [selected, setSelected] = useState<RecipePreview | null>(null);
  const [detail, setDetail] = useState<RecipeDetail | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [collection, setCollection] = useState<"curated" | "personal">(
    "curated",
  );
  const capabilities = useMemo(() => resolveProductCapabilities({
    plan: entitlement?.plan ?? state.user.plan,
    cookbook: entitlement?.cookbook,
    deviceSync: entitlement?.deviceSync,
    adaptiveMobility: entitlement?.adaptiveMobility,
    aiRecipes: entitlement?.aiRecipes,
  }), [entitlement, state.user.plan]);
  const currentDecision = state.dailyDecisions.find(
    (decision) => decision.dateKey === todayKey(),
  ) ?? state.dailyDecisions[0];
  const proteinGap = Math.max(
    0,
    Math.round(currentDecision?.foodGap.protein ?? targets.proteinTarget - stats.protein),
  );
  const trainingContext = currentDecision?.action === "training" || state.workouts.some(
    (workout) => workout.status === "active" || workout.status === "paused",
  );
  const recoveryScore = currentDecision?.readiness ?? targets.recoveryScore;
  const preferredTag: RecipeTag = recoveryScore !== null && recoveryScore < 55
    ? "recovery"
    : trainingContext || proteinGap >= 20
      ? "high_protein"
      : "quick";
  const recoveryFuel = recipes.find((recipe) => recipe.tags.includes(preferredTag)) ?? recipes[0];
  const recoveryFuelReason = proteinGap >= 20
    ? `${proteinGap} ${c.proteinOpen}`
    : recoveryScore !== null && recoveryScore < 55
      ? c.recoveryMatch
      : trainingContext
        ? c.trainingMatch
        : c.planMatch;

  useEffect(() => {
    setRecipes(fallback);
    const token = session?.access_token;
    if (!token) return;
    const controller = new AbortController();
    fetch(`/api/recipes?locale=${locale}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((response) =>
        response.ok
          ? response.json()
          : Promise.reject(new Error("recipes_failed")),
      )
      .then((payload) => {
        setRecipes(payload.recipes);
        setEntitlement(payload.entitlement);
      })
      .catch((requestError) => {
        if (requestError?.name !== "AbortError") setRecipes(fallback);
      });
    fetch("/api/recipes/favorites", {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : { favorites: [] }))
      .then((payload) => setFavorites(new Set(payload.favorites ?? [])))
      .catch(() => undefined);
    return () => controller.abort();
  }, [fallback, locale, session?.access_token]);

  async function openRecipe(recipe: RecipePreview) {
    setSelected(recipe);
    setDetail(null);
    setError(false);
    if (recipe.locked || !session?.access_token) return;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/recipes/${recipe.slug}?locale=${locale}`,
        { headers: { Authorization: `Bearer ${session.access_token}` } },
      );
      if (!response.ok) throw new Error("recipe_failed");
      const payload = await response.json();
      setDetail(payload.recipe);
      setEntitlement(payload.entitlement);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  async function toggleFavorite(recipe: RecipePreview) {
    const token = session?.access_token;
    if (!token || recipe.locked) return;
    const isFavorite = favorites.has(recipe.slug);
    const response = await fetch("/api/recipes/favorites", {
      method: isFavorite ? "DELETE" : "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({ slug: recipe.slug }),
    });
    if (!response.ok) return;
    setFavorites((current) => {
      const next = new Set(current);
      if (isFavorite) next.delete(recipe.slug);
      else next.add(recipe.slug);
      return next;
    });
  }

  return (
    <>
      <div
        className="flex border-b border-white/[0.08]"
        role="tablist"
        aria-label={c.eyebrow}
      >
        {(["curated", "personal"] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={collection === item}
            onClick={() => {
              setCollection(item);
              setSelected(null);
            }}
            className={`h-12 border-b-2 px-4 text-sm font-semibold transition ${collection === item ? "border-[#d8d4cb] text-white" : "border-transparent text-white/38 hover:text-white/65"}`}
          >
            {c[item]}
          </button>
        ))}
      </div>

      {collection === "personal" ? (
        <PersonalCookbook
          locale={locale}
          token={session?.access_token}
          entitlement={entitlement}
          fallbackPlan={state.user.plan}
        />
      ) : (
        <>
          <section className="border-y border-white/[0.08] py-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase text-white/30">
                  <BookOpen className="h-4 w-4" />
                  {c.eyebrow}
                </p>
                <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
                  {c.title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-white/42">{c.body}</p>
              </div>
              {!capabilities.cookbook && (
                <Button href="/premium" variant="premium" size="sm">
                  <LockKeyhole className="h-4 w-4" />
                  {c.upgrade}
                </Button>
              )}
            </div>
          </section>

          {recoveryFuel && (
            <section className="grid gap-4 border-b border-white/[0.08] py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center">
              <button
                type="button"
                onClick={() => openRecipe(recoveryFuel)}
                className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#111316] text-left"
                aria-label={`${c.open}: ${recoveryFuel.title}`}
              >
                <Image src={recoveryFuel.image} alt="" fill sizes="144px" className="object-cover" />
                <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-1 text-[0.6rem] font-semibold uppercase text-white/70 backdrop-blur">
                  {c.illustration}
                </span>
              </button>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[0.65rem] font-semibold uppercase text-white/30"><HeartPulse className="h-4 w-4" />{c.fuelEyebrow}</p>
                <h3 className="mt-2 text-xl font-semibold text-white">{recoveryFuel.title}</h3>
                <p className="mt-2 text-sm leading-5 text-white/42">{recoveryFuelReason}. {c.fuelBody}</p>
                <p className="mt-3 text-xs font-semibold text-white/55">
                  {recoveryFuel.locked ? c.macrosLocked : `${recoveryFuel.calories} kcal · ${recoveryFuel.protein} g P · ${recoveryFuel.minutes} min`}
                </p>
              </div>
              <Button
                variant={recoveryFuel.locked ? "premium" : "secondary"}
                size="sm"
                onClick={() => openRecipe(recoveryFuel)}
              >
                {recoveryFuel.locked ? <LockKeyhole className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                {recoveryFuel.locked ? c.upgrade : c.open}
              </Button>
            </section>
          )}

          <section className="grid grid-cols-1 gap-px overflow-hidden border-y border-white/[0.08] bg-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => (
              <button
                key={recipe.slug}
                onClick={() => openRecipe(recipe)}
                className="group relative min-w-0 bg-[#08090b] text-left focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d8d4cb]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#111316]">
                  <Image
                    src={recipe.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition duration-200 group-hover:scale-[1.015]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
                  <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-black/65 px-2 py-1 text-[0.68rem] font-semibold text-white/72 backdrop-blur">
                    <Clock3 className="h-3 w-3" />
                    {recipe.minutes} min
                  </span>
                  {recipe.locked && (
                    <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-black/65 text-white/75 backdrop-blur">
                      <LockKeyhole className="h-4 w-4" />
                    </span>
                  )}
                  {!recipe.locked && favorites.has(recipe.slug) && (
                    <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-black/65 text-[#d8d4cb] backdrop-blur">
                      <Bookmark className="h-4 w-4 fill-current" />
                    </span>
                  )}
                </div>
                <div className="min-h-40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold leading-6 text-white">
                      {recipe.title}
                    </h3>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-white/28 transition group-hover:translate-x-0.5 group-hover:text-white/60" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/[0.08] px-2 py-1 text-[0.65rem] font-semibold text-white/42"
                      >
                        {tagCopy[locale][tag]}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-y border-white/[0.07] py-2 text-[0.68rem] font-semibold text-white/50">
                    {recipe.locked ? (
                      <span>{c.macrosLocked}</span>
                    ) : (
                      <><span>{recipe.calories} kcal</span><span>{recipe.protein} g P</span></>
                    )}
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-5 text-white/38">
                    {recipe.locked ? c.locked : recipe.description}
                  </p>
                </div>
              </button>
            ))}
          </section>

          <BottomSheet
            open={Boolean(selected)}
            title={selected?.title ?? c.eyebrow}
            onClose={() => {
              setSelected(null);
              setDetail(null);
              setError(false);
            }}
            footer={
              selected ? (
                selected.locked ? (
                  <Button href="/premium" variant="premium" className="w-full">
                    <LockKeyhole className="h-4 w-4" />
                    {c.upgrade}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => toggleFavorite(selected)}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${favorites.has(selected.slug) ? "fill-current" : ""}`}
                    />
                    {favorites.has(selected.slug) ? c.saved : c.save}
                  </Button>
                )
              ) : undefined
            }
          >
            {selected && (
              <div className="space-y-6">
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#111316]">
                  <Image
                    src={selected.image}
                    alt=""
                    fill
                    sizes="560px"
                    className="object-cover"
                  />
                  <span className="absolute bottom-3 left-3 rounded-md bg-black/70 px-2 py-1 text-[0.65rem] font-semibold text-white/65 backdrop-blur">
                    {c.illustration}
                  </span>
                </div>
                {selected.locked && (
                  <div className="py-2 text-center">
                    <LockKeyhole className="mx-auto h-6 w-6 text-[#d8d4cb]" />
                    <p className="mt-3 text-xl font-semibold">{c.locked}</p>
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/42">
                      {c.included}
                    </p>
                  </div>
                )}
                {loading && (
                  <div className="flex items-center justify-center gap-3 py-10 text-sm text-white/50">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                    {c.loading}
                  </div>
                )}
                {error && (
                  <div className="py-8 text-center">
                    <p className="text-sm text-white/50">{c.error}</p>
                    <Button
                      className="mt-4"
                      variant="secondary"
                      size="sm"
                      onClick={() => openRecipe(selected)}
                    >
                      {c.retry}
                    </Button>
                  </div>
                )}
                {detail && <RecipeBody recipe={detail} locale={locale} />}
              </div>
            )}
          </BottomSheet>
        </>
      )}
    </>
  );
}

function RecipeBody({
  recipe,
  locale,
}: {
  recipe: RecipeDetail;
  locale: Locale;
}) {
  const c = copy[locale];
  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm leading-6 text-white/48">{recipe.description}</p>
        <div className="mt-4 grid grid-cols-4 border-y border-white/[0.08]">
          {[
            ["kcal", recipe.calories],
            ["P", `${recipe.protein}g`],
            ["C", `${recipe.carbs}g`],
            ["F", `${recipe.fat}g`],
          ].map(([label, value]) => (
            <div
              key={label}
              className="border-l border-white/[0.08] py-3 text-center first:border-l-0"
            >
              <p className="text-[0.62rem] font-semibold uppercase text-white/28">
                {label}
              </p>
              <p className="mt-1 font-semibold">{value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-right text-[0.65rem] font-medium text-white/28">
          {c.serving}
        </p>
      </div>
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Utensils className="h-4 w-4 text-[#d8d4cb]" />
          {c.ingredients}
        </h3>
        <div className="mt-3 divide-y divide-white/[0.07] border-y border-white/[0.08]">
          {recipe.ingredients.map((ingredient) => (
            <div
              key={ingredient.name}
              className="flex items-center justify-between gap-4 py-3 text-sm"
            >
              <span className="text-white/72">{ingredient.name}</span>
              <span className="shrink-0 font-medium text-white/38">
                {ingredient.amount} {ingredient.unit}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-[#d8d4cb]" />
          {c.steps}
        </h3>
        <ol className="mt-3 space-y-3">
          {recipe.steps.map((step, index) => (
            <li
              key={step}
              className="grid grid-cols-[28px_1fr] gap-3 text-sm leading-6 text-white/58"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.1] text-xs font-semibold text-white/50">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex items-center gap-2 border-t border-white/[0.08] pt-4 text-xs text-white/34">
        <Check className="h-4 w-4" />
        {recipe.servings} {c.servings} · {recipe.minutes} min
      </div>
    </div>
  );
}
