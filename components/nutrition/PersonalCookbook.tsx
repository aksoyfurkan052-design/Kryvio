"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  BookOpen,
  Check,
  ChefHat,
  Clock3,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { resolveProductCapabilities } from "@kryvio/core";
import { confidenceLabel } from "@kryvio/product-ui";
import type {
  Entitlement,
  Locale,
  RecipeIngredient,
  UserRecipe,
  UserRecipeDraft,
} from "@/lib/types";

const MessageResponse = dynamic(
  () =>
    import("@/components/ai-elements/message").then(
      (module) => module.MessageResponse,
    ),
  { ssr: false },
);

type PersonalCookbookProps = {
  locale: Locale;
  token?: string;
  entitlement: Entitlement | null;
  fallbackPlan: "free" | "pro" | "ultra";
};

type ComposerMode = "manual" | "ai" | null;

const emptyIngredient = (): RecipeIngredient => ({
  name: "",
  amount: 100,
  unit: "g",
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
});

const copy = {
  de: {
    title: "Deine Rezepte",
    body: "Eigene Rezepte bleiben privat in deinem Konto. Makros werden aus den bestätigten Zutaten berechnet.",
    add: "Rezept hinzufügen",
    ai: "Mit AI erstellen",
    ultra: "AI-Rezepte mit Ultra",
    empty: "Noch keine eigenen Rezepte",
    emptyBody:
      "Speichere dein erstes Rezept oder lass dir mit Ultra einen Vorschlag erstellen.",
    loading: "Rezepte werden geladen",
    error: "Der Vorgang konnte nicht abgeschlossen werden.",
    retry: "Erneut versuchen",
    upgradeTitle: "Dein persönliches Kochbuch ist Pro",
    upgradeBody:
      "Pro speichert eigene Rezepte. Ultra erstellt zusätzlich personalisierte Vorschläge, die du vor dem Speichern prüfst.",
    upgrade: "Pro ansehen",
    manualTitle: "Eigenes Rezept",
    aiTitle: "AI-Rezeptvorschlag",
    recipeName: "Rezeptname",
    description: "Kurze Beschreibung",
    servings: "Portionen",
    minutes: "Minuten",
    ingredients: "Zutaten",
    ingredient: "Zutat",
    amount: "Menge",
    unit: "Einheit",
    macros: "Makros für diese Menge",
    calories: "kcal",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fett",
    addIngredient: "Zutat hinzufügen",
    steps: "Zubereitung",
    stepsHint: "Ein Schritt pro Zeile",
    save: "Prüfen und speichern",
    saving: "Wird gespeichert",
    aiPrompt: "Was soll das Rezept leisten?",
    aiPlaceholder:
      "Zum Beispiel: proteinreiches vegetarisches Abendessen ohne Nüsse",
    generate: "Vorschlag erstellen",
    generating: "Vorschlag wird erstellt",
    confirm: "Vorschlag speichern",
    confirmHint: "Kryvio speichert nichts, bevor du bestätigst.",
    estimate: "Geschätzte Werte",
    fallback: "Lokaler Ersatzvorschlag",
    delete: "Rezept löschen",
    illustrative: "Illustrative Darstellung",
    sourceAi: "AI-Vorschlag, bestätigt",
    sourceManual: "Eigenes Rezept",
    close: "Schließen",
  },
  en: {
    title: "Your recipes",
    body: "Personal recipes stay private in your account. Macros are calculated from the ingredients you confirm.",
    add: "Add recipe",
    ai: "Create with AI",
    ultra: "AI recipes with Ultra",
    empty: "No personal recipes yet",
    emptyBody: "Save your first recipe or use Ultra to create a proposal.",
    loading: "Loading recipes",
    error: "The action could not be completed.",
    retry: "Try again",
    upgradeTitle: "Your personal cookbook is Pro",
    upgradeBody:
      "Pro saves personal recipes. Ultra also creates personalized proposals that you review before saving.",
    upgrade: "View Pro",
    manualTitle: "Personal recipe",
    aiTitle: "AI recipe proposal",
    recipeName: "Recipe name",
    description: "Short description",
    servings: "Servings",
    minutes: "Minutes",
    ingredients: "Ingredients",
    ingredient: "Ingredient",
    amount: "Amount",
    unit: "Unit",
    macros: "Macros for this amount",
    calories: "kcal",
    protein: "Protein",
    carbs: "Carbs",
    fat: "Fat",
    addIngredient: "Add ingredient",
    steps: "Method",
    stepsHint: "One step per line",
    save: "Review and save",
    saving: "Saving",
    aiPrompt: "What should the recipe achieve?",
    aiPlaceholder: "For example: high-protein vegetarian dinner without nuts",
    generate: "Create proposal",
    generating: "Creating proposal",
    confirm: "Save proposal",
    confirmHint: "Kryvio saves nothing until you confirm.",
    estimate: "Estimated values",
    fallback: "Local fallback proposal",
    delete: "Delete recipe",
    illustrative: "Illustrative image",
    sourceAi: "AI proposal, confirmed",
    sourceManual: "Personal recipe",
    close: "Close",
  },
  tr: {
    title: "Tariflerin",
    body: "Kişisel tariflerin hesabında gizli kalır. Makrolar onayladığın malzemelerden hesaplanır.",
    add: "Tarif ekle",
    ai: "AI ile oluştur",
    ultra: "Ultra ile AI tarifleri",
    empty: "Henüz kişisel tarif yok",
    emptyBody: "İlk tarifini kaydet veya Ultra ile bir öneri oluştur.",
    loading: "Tarifler yükleniyor",
    error: "İşlem tamamlanamadı.",
    retry: "Tekrar dene",
    upgradeTitle: "Kişisel yemek kitabın Pro özelliğidir",
    upgradeBody:
      "Pro kişisel tarifleri kaydeder. Ultra ayrıca kaydetmeden önce inceleyeceğin kişisel öneriler oluşturur.",
    upgrade: "Pro'yu gör",
    manualTitle: "Kişisel tarif",
    aiTitle: "AI tarif önerisi",
    recipeName: "Tarif adı",
    description: "Kısa açıklama",
    servings: "Porsiyon",
    minutes: "Dakika",
    ingredients: "Malzemeler",
    ingredient: "Malzeme",
    amount: "Miktar",
    unit: "Birim",
    macros: "Bu miktarın makroları",
    calories: "kcal",
    protein: "Protein",
    carbs: "Karbonhidrat",
    fat: "Yağ",
    addIngredient: "Malzeme ekle",
    steps: "Hazırlama",
    stepsHint: "Her satıra bir adım",
    save: "Kontrol et ve kaydet",
    saving: "Kaydediliyor",
    aiPrompt: "Tarif hangi hedefe uygun olsun?",
    aiPlaceholder:
      "Örneğin: kuruyemişsiz, yüksek proteinli vejetaryen akşam yemeği",
    generate: "Öneri oluştur",
    generating: "Öneri oluşturuluyor",
    confirm: "Öneriyi kaydet",
    confirmHint: "Sen onaylamadan Kryvio hiçbir şeyi kaydetmez.",
    estimate: "Tahmini değerler",
    fallback: "Yerel yedek öneri",
    delete: "Tarifi sil",
    illustrative: "Temsili görsel",
    sourceAi: "AI önerisi, onaylandı",
    sourceManual: "Kişisel tarif",
    close: "Kapat",
  },
} as const;

export function PersonalCookbook({
  locale,
  token,
  entitlement,
  fallbackPlan,
}: PersonalCookbookProps) {
  const c = copy[locale];
  const capabilities = resolveProductCapabilities({
    plan: entitlement?.plan ?? fallbackPlan,
    cookbook: entitlement?.cookbook,
    deviceSync: entitlement?.deviceSync,
    adaptiveMobility: entitlement?.adaptiveMobility,
    aiRecipes: entitlement?.aiRecipes,
  });
  const hasCookbook = capabilities.cookbook;
  const hasAi = capabilities.aiRecipes;
  const [recipes, setRecipes] = useState<UserRecipe[]>([]);
  const [selected, setSelected] = useState<UserRecipe | null>(null);
  const [composer, setComposer] = useState<ComposerMode>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const loadRecipes = useCallback(async () => {
    if (!token || !hasCookbook) return;
    setLoading(true);
    setError(false);
    try {
      const response = await fetch("/api/recipes/user", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("recipes_failed");
      const payload = await response.json();
      setRecipes(payload.recipes ?? []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [hasCookbook, token]);

  useEffect(() => {
    void loadRecipes();
  }, [loadRecipes]);

  async function saveRecipe(draft: UserRecipeDraft) {
    if (!token) throw new Error("authentication_required");
    const response = await fetch("/api/recipes/user", {
      method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
      body: JSON.stringify(draft),
    });
    if (!response.ok) throw new Error("recipe_write_failed");
    const payload = await response.json();
    setRecipes((current) => [payload.recipe, ...current]);
    setSelected(payload.recipe);
    setComposer(null);
  }

  async function deleteRecipe(recipe: UserRecipe) {
    if (!token) return;
    const response = await fetch("/api/recipes/user", {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({ id: recipe.id }),
    });
    if (!response.ok) return;
    setRecipes((current) => current.filter((item) => item.id !== recipe.id));
    setSelected(null);
  }

  if (!hasCookbook) {
    return (
      <section className="border-y border-white/[0.08] py-16 text-center">
        <BookOpen className="mx-auto h-7 w-7 text-[#d8d4cb]" />
        <h3 className="mt-4 text-2xl font-semibold text-white">
          {c.upgradeTitle}
        </h3>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/42">
          {c.upgradeBody}
        </p>
        <Button href="/premium" variant="premium" className="mt-6">
          {c.upgrade}
        </Button>
      </section>
    );
  }

  return (
    <>
      <section className="flex flex-col justify-between gap-5 border-y border-white/[0.08] py-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase text-white/30">
            <ChefHat className="h-4 w-4" />
            {c.title}
          </p>
          <p className="mt-3 text-sm leading-6 text-white/42">{c.body}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setComposer("manual")}
          >
            <Plus className="h-4 w-4" />
            {c.add}
          </Button>
          {hasAi ? (
            <Button
              variant="premium"
              size="sm"
              onClick={() => setComposer("ai")}
            >
              <Sparkles className="h-4 w-4" />
              {c.ai}
            </Button>
          ) : (
            <Button href="/premium" variant="ghost" size="sm">
              <Sparkles className="h-4 w-4" />
              {c.ultra}
            </Button>
          )}
        </div>
      </section>

      {loading && (
        <div
          className="flex items-center justify-center gap-3 border-b border-white/[0.08] py-16 text-sm text-white/46"
          aria-live="polite"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          {c.loading}
        </div>
      )}
      {error && !loading && (
        <div
          className="border-b border-white/[0.08] py-14 text-center"
          role="alert"
        >
          <p className="text-sm text-white/48">{c.error}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={loadRecipes}
          >
            {c.retry}
          </Button>
        </div>
      )}
      {!loading && !error && recipes.length === 0 && (
        <div className="border-b border-white/[0.08] py-16 text-center">
          <Utensils className="mx-auto h-6 w-6 text-white/30" />
          <h3 className="mt-4 text-xl font-semibold text-white">{c.empty}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/40">
            {c.emptyBody}
          </p>
        </div>
      )}
      {!loading && recipes.length > 0 && (
        <section className="grid grid-cols-1 gap-px overflow-hidden border-b border-white/[0.08] bg-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <button
              key={recipe.id}
              onClick={() => setSelected(recipe)}
              className="group min-w-0 bg-[#08090b] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d8d4cb]"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#111316]">
                <Image
                  src={
                    recipe.source === "ai"
                      ? "/recipes/chicken-rice-balance-bowl.png"
                      : "/recipes/overnight-protein-oats.png"
                  }
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover transition duration-200 group-hover:scale-[1.015]"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 to-transparent" />
                <span className="absolute bottom-3 left-3 rounded-md bg-black/65 px-2 py-1 text-[0.65rem] font-semibold text-white/65 backdrop-blur">
                  {c.illustrative}
                </span>
              </div>
              <div className="p-4">
                <p className="text-[0.65rem] font-semibold uppercase text-white/30">
                  {recipe.source === "ai" ? c.sourceAi : c.sourceManual}
                </p>
                <h3 className="mt-2 line-clamp-2 text-lg font-semibold text-white">
                  {recipe.title}
                </h3>
                <div className="mt-4 flex items-center gap-4 text-xs text-white/40">
                  <span className="flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5" />
                    {recipe.minutes} min
                  </span>
                  <span>{recipe.calories} kcal</span>
                  <span>{recipe.protein}g P</span>
                </div>
              </div>
            </button>
          ))}
        </section>
      )}

      <BottomSheet
        open={Boolean(selected)}
        title={selected?.title ?? c.title}
        onClose={() => setSelected(null)}
        footer={
          selected ? (
            <Button
              variant="ghost"
              className="w-full text-red-200/70 hover:bg-red-500/10 hover:text-red-100"
              onClick={() => deleteRecipe(selected)}
            >
              <Trash2 className="h-4 w-4" />
              {c.delete}
            </Button>
          ) : undefined
        }
      >
        {selected && <UserRecipeBody recipe={selected} locale={locale} />}
      </BottomSheet>

      <BottomSheet
        open={composer === "manual"}
        title={c.manualTitle}
        onClose={() => setComposer(null)}
      >
        <ManualRecipeForm locale={locale} onSave={saveRecipe} />
      </BottomSheet>

      <BottomSheet
        open={composer === "ai"}
        title={c.aiTitle}
        onClose={() => setComposer(null)}
      >
        <AiRecipeComposer locale={locale} token={token} onSave={saveRecipe} />
      </BottomSheet>
    </>
  );
}

function ManualRecipeForm({
  locale,
  onSave,
}: {
  locale: Locale;
  onSave: (draft: UserRecipeDraft) => Promise<void>;
}) {
  const c = copy[locale];
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [servings, setServings] = useState(2);
  const [minutes, setMinutes] = useState(20);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([
    emptyIngredient(),
  ]);
  const [steps, setSteps] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  const valid =
    title.trim().length >= 2 &&
    ingredients.every((item) => item.name.trim() && item.amount > 0) &&
    steps.trim().length > 0;

  async function submit() {
    if (!valid) return;
    setSaving(true);
    setError(false);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        locale,
        servings,
        minutes,
        ingredients,
        steps: steps
          .split("\n")
          .map((step) => step.trim())
          .filter(Boolean),
        source: "manual",
        warnings: [],
      });
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4">
        <Field label={c.recipeName}>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={inputClass}
            maxLength={120}
          />
        </Field>
        <Field label={c.description}>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={`${inputClass} min-h-24 resize-y py-3`}
            maxLength={320}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={c.servings}>
            <input
              type="number"
              min={1}
              max={12}
              value={servings}
              onChange={(event) => setServings(Number(event.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label={c.minutes}>
            <input
              type="number"
              min={1}
              max={360}
              value={minutes}
              onChange={(event) => setMinutes(Number(event.target.value))}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white">{c.ingredients}</h3>
        <div className="mt-3 divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {ingredients.map((ingredient, index) => (
            <div key={index} className="space-y-3 py-4">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Field label={c.ingredient}>
                    <input
                      value={ingredient.name}
                      onChange={(event) =>
                        updateIngredient(index, "name", event.target.value)
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    aria-label={c.close}
                    onClick={() =>
                      setIngredients((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-white/38 hover:bg-white/[0.06] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field label={c.amount}>
                  <input
                    type="number"
                    min={0.1}
                    value={ingredient.amount}
                    onChange={(event) =>
                      updateIngredient(
                        index,
                        "amount",
                        Number(event.target.value),
                      )
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label={c.unit}>
                  <select
                    value={ingredient.unit}
                    onChange={(event) =>
                      updateIngredient(
                        index,
                        "unit",
                        event.target.value as RecipeIngredient["unit"],
                      )
                    }
                    className={inputClass}
                  >
                    {["g", "ml", "piece", "tbsp", "tsp"].map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <p className="text-[0.65rem] font-semibold uppercase text-white/28">
                {c.macros}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(["calories", "protein", "carbs", "fat"] as const).map(
                  (key) => (
                    <Field key={key} label={c[key]}>
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        value={ingredient[key]}
                        onChange={(event) =>
                          updateIngredient(
                            index,
                            key,
                            Number(event.target.value),
                          )
                        }
                        className={`${inputClass} px-2 text-center`}
                      />
                    </Field>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3"
          onClick={() =>
            setIngredients((current) => [...current, emptyIngredient()])
          }
        >
          <Plus className="h-4 w-4" />
          {c.addIngredient}
        </Button>
      </div>

      <Field label={c.steps}>
        <textarea
          value={steps}
          onChange={(event) => setSteps(event.target.value)}
          placeholder={c.stepsHint}
          className={`${inputClass} min-h-32 resize-y py-3`}
        />
      </Field>
      {error && (
        <p className="text-sm text-red-200/75" role="alert">
          {c.error}
        </p>
      )}
      <Button className="w-full" disabled={!valid || saving} onClick={submit}>
        {saving ? c.saving : c.save}
      </Button>
    </div>
  );

  function updateIngredient<K extends keyof RecipeIngredient>(
    index: number,
    key: K,
    value: RecipeIngredient[K],
  ) {
    setIngredients((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    );
  }
}

function AiRecipeComposer({
  locale,
  token,
  onSave,
}: {
  locale: Locale;
  token?: string;
  onSave: (draft: UserRecipeDraft) => Promise<void>;
}) {
  const c = copy[locale];
  const [prompt, setPrompt] = useState("");
  const [servings, setServings] = useState(2);
  const [proposal, setProposal] = useState<UserRecipeDraft | null>(null);
  const [generationSource, setGenerationSource] = useState<
    "ai" | "fallback" | null
  >(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(false);

  async function generate() {
    if (!token || prompt.trim().length < 3) return;
    setWorking(true);
    setError(false);
    try {
      const response = await fetch("/api/recipes/generate", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ locale, prompt: prompt.trim(), servings }),
      });
      if (!response.ok) throw new Error("generation_failed");
      const payload = await response.json();
      setProposal(payload.proposal);
      setGenerationSource(payload.generationSource);
    } catch {
      setError(true);
    } finally {
      setWorking(false);
    }
  }

  async function confirm() {
    if (!proposal) return;
    setWorking(true);
    setError(false);
    try {
      await onSave(proposal);
    } catch {
      setError(true);
      setWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      {!proposal ? (
        <>
          <Field label={c.aiPrompt}>
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={c.aiPlaceholder}
              className={`${inputClass} min-h-32 resize-y py-3`}
              maxLength={600}
            />
          </Field>
          <Field label={c.servings}>
            <input
              type="number"
              min={1}
              max={8}
              value={servings}
              onChange={(event) => setServings(Number(event.target.value))}
              className={inputClass}
            />
          </Field>
          {error && (
            <p className="text-sm text-red-200/75" role="alert">
              {c.error}
            </p>
          )}
          <Button
            variant="premium"
            className="w-full"
            disabled={working || prompt.trim().length < 3}
            onClick={generate}
          >
            <Sparkles className="h-4 w-4" />
            {working ? c.generating : c.generate}
          </Button>
        </>
      ) : (
        <>
          <div className="border-y border-white/[0.08] py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.65rem] font-semibold uppercase text-white/30">
                {generationSource === "fallback" ? c.fallback : c.estimate}
              </p>
              {proposal.confidence !== undefined && (
                <span className="text-xs text-white/38">
                  {confidenceLabel(locale, proposal.confidence, { context: "ai_estimate" })}
                </span>
              )}
            </div>
            <MessageResponse className="mt-3 text-xl font-semibold text-white">
              {proposal.title}
            </MessageResponse>
            <MessageResponse className="mt-2 text-sm leading-6 text-white/48">
              {proposal.description}
            </MessageResponse>
          </div>
          <UserRecipeDraftBody recipe={proposal} locale={locale} />
          <p className="flex items-center gap-2 text-xs text-white/38">
            <Check className="h-4 w-4 text-[#d8d4cb]" />
            {c.confirmHint}
          </p>
          {error && (
            <p className="text-sm text-red-200/75" role="alert">
              {c.error}
            </p>
          )}
          <Button
            variant="premium"
            className="w-full"
            disabled={working}
            onClick={confirm}
          >
            {working ? c.saving : c.confirm}
          </Button>
        </>
      )}
    </div>
  );
}

function UserRecipeBody({
  recipe,
  locale,
}: {
  recipe: UserRecipe;
  locale: Locale;
}) {
  return <UserRecipeDraftBody recipe={recipe} locale={locale} />;
}

function UserRecipeDraftBody({
  recipe,
  locale,
}: {
  recipe: UserRecipeDraft;
  locale: Locale;
}) {
  const c = copy[locale];
  const macros = useMemo(
    () => [
      ["kcal", recipe.calories ?? 0],
      ["P", `${recipe.protein ?? 0}g`],
      ["C", `${recipe.carbs ?? 0}g`],
      ["F", `${recipe.fat ?? 0}g`],
    ],
    [recipe.calories, recipe.carbs, recipe.fat, recipe.protein],
  );
  return (
    <div className="space-y-7">
      <div className="grid grid-cols-4 border-y border-white/[0.08]">
        {macros.map(([label, value]) => (
          <div
            key={label}
            className="border-l border-white/[0.08] py-3 text-center first:border-l-0"
          >
            <p className="text-[0.62rem] font-semibold uppercase text-white/28">
              {label}
            </p>
            <p className="mt-1 font-semibold text-white">{value}</p>
          </div>
        ))}
      </div>
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Utensils className="h-4 w-4 text-[#d8d4cb]" />
          {c.ingredients}
        </h3>
        <div className="mt-3 divide-y divide-white/[0.07] border-y border-white/[0.08]">
          {recipe.ingredients.map((ingredient, index) => (
            <div
              key={`${ingredient.name}-${index}`}
              className="flex items-center justify-between gap-4 py-3 text-sm"
            >
              <span className="text-white/72">{ingredient.name}</span>
              <span className="shrink-0 text-white/38">
                {ingredient.amount} {ingredient.unit}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="h-4 w-4 text-[#d8d4cb]" />
          {c.steps}
        </h3>
        <ol className="mt-3 space-y-3">
          {recipe.steps.map((step, index) => (
            <li
              key={`${step}-${index}`}
              className="grid grid-cols-[28px_1fr] gap-3 text-sm leading-6 text-white/58"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.1] text-xs font-semibold text-white/50">
                {index + 1}
              </span>
              {recipe.source === "ai" ? (
                <MessageResponse>{step}</MessageResponse>
              ) : (
                <span>{step}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
      {recipe.warnings.length > 0 && (
        <div className="border-t border-white/[0.08] pt-4 text-xs leading-5 text-white/38">
          {recipe.warnings.map((warning) => (
            <MessageResponse key={warning}>{warning}</MessageResponse>
          ))}
        </div>
      )}
      <p className="flex items-center gap-2 border-t border-white/[0.08] pt-4 text-xs text-white/34">
        <Clock3 className="h-4 w-4" />
        {recipe.servings} {c.servings} · {recipe.minutes} min · {c.estimate}
      </p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-semibold text-white/48">
      <span className="mb-2 block">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "h-11 w-full rounded-lg border border-white/[0.1] bg-white/[0.045] px-3 text-sm text-white outline-none transition placeholder:text-white/22 focus:border-[#d8d4cb]/45 focus:ring-2 focus:ring-[#d8d4cb]/10";
