import type { Locale, PlanTier, RecipeDetail, RecipeIngredient, RecipePreview, RecipeTag } from "@/lib/types"
import { resolveProductCapabilities } from "@kryvio/core"

type Copy = Record<Locale, string>
type FoodKey = keyof typeof foods
type RecipeSeed = {
  slug: string
  title: Copy
  description: Copy
  tags: RecipeTag[]
  minutes: number
  servings: number
  parts: Array<[FoodKey, number]>
  style: "bowl" | "pan" | "oven" | "blend" | "no_cook" | "soup"
  allergens?: Copy[]
}

const foods = {
  oats: food("Haferflocken", "Oats", "Yulaf", 389, 16.9, 66.3, 6.9),
  skyr: food("Skyr", "Skyr", "Skyr", 63, 11, 4, 0.2),
  berries: food("Beeren", "Berries", "Orman meyveleri", 50, 1, 12, 0.4),
  banana: food("Banane", "Banana", "Muz", 89, 1.1, 22.8, 0.3),
  egg: food("Ei", "Egg", "Yumurta", 143, 12.6, 0.7, 9.5),
  avocado: food("Avocado", "Avocado", "Avokado", 160, 2, 8.5, 14.7),
  rye: food("Roggenbrot", "Rye bread", "Çavdar ekmeği", 259, 8.5, 48, 3.3),
  chicken: food("Hähnchenbrust", "Chicken breast", "Tavuk göğsü", 165, 31, 0, 3.6),
  turkey: food("Putenbrust", "Turkey breast", "Hindi göğsü", 135, 29, 0, 1.6),
  beef: food("Mageres Rind", "Lean beef", "Yağsız dana", 190, 27, 0, 8),
  salmon: food("Lachs", "Salmon", "Somon", 208, 20, 0, 13),
  shrimp: food("Garnelen", "Shrimp", "Karides", 99, 24, 0.2, 0.3),
  tuna: food("Thunfisch", "Tuna", "Ton balığı", 116, 26, 0, 1),
  tofu: food("Tofu", "Tofu", "Tofu", 144, 17, 2.8, 8.7),
  rice: food("Reis gekocht", "Cooked rice", "Pişmiş pirinç", 130, 2.7, 28, 0.3),
  quinoa: food("Quinoa gekocht", "Cooked quinoa", "Pişmiş kinoa", 120, 4.4, 21.3, 1.9),
  potato: food("Kartoffeln", "Potatoes", "Patates", 77, 2, 17, 0.1),
  pasta: food("Vollkornpasta gekocht", "Cooked wholegrain pasta", "Pişmiş tam buğday makarna", 149, 5.7, 30, 1.1),
  soba: food("Soba-Nudeln gekocht", "Cooked soba noodles", "Pişmiş soba eriştesi", 99, 5.1, 21.4, 0.1),
  couscous: food("Couscous gekocht", "Cooked couscous", "Pişmiş kuskus", 112, 3.8, 23.2, 0.2),
  lentils: food("Linsen gekocht", "Cooked lentils", "Pişmiş mercimek", 116, 9, 20, 0.4),
  chickpeas: food("Kichererbsen gekocht", "Cooked chickpeas", "Pişmiş nohut", 164, 8.9, 27.4, 2.6),
  beans: food("Bohnen gekocht", "Cooked beans", "Pişmiş fasulye", 127, 8.7, 22.8, 0.5),
  edamame: food("Edamame", "Edamame", "Edamame", 121, 11.9, 8.9, 5.2),
  broccoli: food("Brokkoli", "Broccoli", "Brokoli", 35, 2.4, 7.2, 0.4),
  spinach: food("Spinat", "Spinach", "Ispanak", 23, 2.9, 3.6, 0.4),
  vegetables: food("Gemüsemix", "Mixed vegetables", "Karışık sebze", 48, 2.4, 9, 0.5),
  tomato: food("Tomaten", "Tomatoes", "Domates", 18, 0.9, 3.9, 0.2),
  feta: food("Feta", "Feta", "Beyaz peynir", 264, 14.2, 4.1, 21.3),
  cottage: food("Hüttenkäse", "Cottage cheese", "Lor peyniri", 98, 11.1, 3.4, 4.3),
  yogurt: food("Protein-Joghurt", "Protein yogurt", "Protein yoğurt", 73, 10, 4.5, 1.5),
  whey: food("Proteinpulver", "Protein powder", "Protein tozu", 380, 75, 10, 6),
  almond: food("Mandeln", "Almonds", "Badem", 579, 21.2, 21.6, 49.9),
  dates: food("Datteln", "Dates", "Hurma", 282, 2.5, 75, 0.4),
  wrap: food("Vollkorn-Wrap", "Wholegrain wrap", "Tam buğday lavaş", 290, 9, 49, 7),
  hummus: food("Hummus", "Hummus", "Humus", 166, 7.9, 14.3, 9.6),
  falafel: food("Falafel", "Falafel", "Falafel", 333, 13.3, 31.8, 17.8),
  pesto: food("Pesto", "Pesto", "Pesto", 380, 4, 8, 36),
  milk: food("Milch", "Milk", "Süt", 47, 3.4, 4.9, 1.5),
  mango: food("Mango", "Mango", "Mango", 60, 0.8, 15, 0.4),
  cocoa: food("Kakao", "Cocoa", "Kakao", 228, 19.6, 57.9, 13.7),
  apple: food("Apfel", "Apple", "Elma", 52, 0.3, 13.8, 0.2),
} as const

const seeds: RecipeSeed[] = [
  seed("skyr-berry-power-bowl", ["Skyr-Beeren Power Bowl", "Skyr Berry Power Bowl", "Skyr Orman Meyveli Güç Kasesi"], ["Schnelles Frühstück mit viel Protein und frischen Beeren.", "Fast high-protein breakfast with fresh berries.", "Taze meyveli hızlı ve yüksek proteinli kahvaltı."], ["high_protein", "quick"], 8, 1, [["skyr", 300], ["berries", 120], ["oats", 45], ["almond", 15]], "no_cook"),
  seed("egg-avocado-rye", ["Ei-Avocado Roggenbrot", "Egg Avocado Rye", "Yumurtalı Avokadolu Çavdar"], ["Sättigendes Frühstück mit Protein und gesunden Fetten.", "Satisfying breakfast with protein and healthy fats.", "Protein ve sağlıklı yağ içeren doyurucu kahvaltı."], ["quick", "halal"], 12, 1, [["egg", 140], ["avocado", 80], ["rye", 100], ["tomato", 80]], "pan"),
  seed("overnight-protein-oats", ["Overnight Protein Oats", "Overnight Protein Oats", "Gecelik Proteinli Yulaf"], ["Am Abend vorbereitet, morgens sofort bereit.", "Prepared at night and ready in the morning.", "Akşam hazırlanır, sabah hemen hazırdır."], ["high_protein", "meal_prep"], 7, 1, [["oats", 60], ["milk", 180], ["whey", 30], ["berries", 100]], "no_cook"),
  seed("tofu-scramble-toast", ["Tofu Scramble Toast", "Tofu Scramble Toast", "Tofulu Karışık Tost"], ["Herzhaftes veganes Frühstück mit stabilem Protein.", "Savory vegan breakfast with solid protein.", "Dengeli proteinli tuzlu vegan kahvaltı."], ["vegan", "high_protein"], 16, 1, [["tofu", 220], ["spinach", 80], ["tomato", 100], ["rye", 90]], "pan"),
  seed("cottage-apple-crunch", ["Hüttenkäse-Apfel Crunch", "Cottage Apple Crunch", "Elmalı Lor Peyniri Crunch"], ["Kühler Protein-Snack mit Apfel und Mandeln.", "Cool protein snack with apple and almonds.", "Elma ve bademli serin protein atıştırması."], ["high_protein", "quick"], 6, 1, [["cottage", 250], ["apple", 140], ["almond", 18]], "no_cook"),
  seed("banana-protein-pancakes", ["Bananen-Protein-Pancakes", "Banana Protein Pancakes", "Muzlu Protein Pankek"], ["Weiche Pancakes für Trainingstage.", "Soft pancakes for training days.", "Antrenman günleri için yumuşak pankek."], ["high_protein", "vegetarian"], 18, 2, [["banana", 140], ["egg", 120], ["oats", 80], ["whey", 35]], "pan"),
  seed("chicken-rice-balance-bowl", ["Chicken Rice Balance Bowl", "Chicken Rice Balance Bowl", "Tavuklu Pirinç Denge Kasesi"], ["Klare Meal-Prep-Basis für Leistungstage.", "Straightforward meal-prep base for performance days.", "Performans günleri için net öğün hazırlığı."], ["high_protein", "meal_prep", "halal"], 28, 2, [["chicken", 320], ["rice", 360], ["broccoli", 240], ["avocado", 80]], "bowl"),
  seed("salmon-potato-greens", ["Lachs mit Kartoffeln und Greens", "Salmon Potato Greens", "Somon Patates ve Yeşillik"], ["Omega-3-reiche Hauptmahlzeit mit ruhiger Sättigung.", "Omega-3 rich main meal with steady satiety.", "Omega-3 açısından zengin doyurucu ana öğün."], ["recovery", "high_protein"], 32, 2, [["salmon", 300], ["potato", 420], ["spinach", 180], ["tomato", 120]], "oven"),
  seed("turkey-quinoa-meal-prep", ["Puten-Quinoa Meal Prep", "Turkey Quinoa Meal Prep", "Hindi Kinoalı Öğün Hazırlığı"], ["Proteinreiche Box für zwei planbare Mahlzeiten.", "High-protein box for two planned meals.", "İki planlı öğün için yüksek proteinli kutu."], ["meal_prep", "high_protein", "halal"], 30, 2, [["turkey", 320], ["quinoa", 360], ["vegetables", 260], ["hummus", 80]], "bowl"),
  seed("beef-broccoli-noodles", ["Rind-Brokkoli Noodles", "Beef Broccoli Noodles", "Dana Brokoli Erişte"], ["Kräftige Pfanne mit kontrollierter Portionsgröße.", "Bold skillet with a controlled portion.", "Kontrollü porsiyonlu güçlü tava yemeği."], ["high_protein", "halal"], 24, 2, [["beef", 300], ["soba", 360], ["broccoli", 260], ["vegetables", 120]], "pan"),
  seed("lemon-chicken-couscous", ["Zitronen-Hähnchen Couscous", "Lemon Chicken Couscous", "Limonlu Tavuk Kuskus"], ["Leichte, schnelle Bowl für kontrollierte Trainingstage.", "Light, fast bowl for controlled training days.", "Kontrollü antrenman günleri için hafif ve hızlı kase."], ["quick", "high_protein", "halal"], 22, 2, [["chicken", 300], ["couscous", 360], ["tomato", 160], ["spinach", 120]], "bowl"),
  seed("tuna-bean-salad", ["Thunfisch-Bohnen Salat", "Tuna Bean Salad", "Ton Balıklı Fasulye Salatası"], ["Kalte Proteinmahlzeit ohne Kochaufwand.", "Cold protein meal with minimal cooking.", "Az pişirme gerektiren soğuk protein öğünü."], ["quick", "high_protein"], 10, 2, [["tuna", 260], ["beans", 300], ["tomato", 180], ["avocado", 100]], "no_cook"),
  seed("teriyaki-tofu-rice", ["Teriyaki Tofu Rice", "Teriyaki Tofu Rice", "Teriyaki Tofulu Pirinç"], ["Vegane Performance-Bowl mit knusprigem Tofu.", "Vegan performance bowl with crisp tofu.", "Çıtır tofulu vegan performans kasesi."], ["vegan", "meal_prep"], 27, 2, [["tofu", 360], ["rice", 360], ["edamame", 180], ["broccoli", 220]], "pan"),
  seed("lentil-feta-bowl", ["Linsen-Feta Bowl", "Lentil Feta Bowl", "Mercimekli Beyaz Peynir Kasesi"], ["Ballaststoffreiche vegetarische Alltagsmahlzeit.", "Fiber-rich vegetarian everyday meal.", "Lifli vejetaryen günlük öğün."], ["vegetarian", "meal_prep"], 16, 2, [["lentils", 360], ["feta", 100], ["tomato", 180], ["spinach", 120]], "bowl"),
  seed("chickpea-spinach-curry", ["Kichererbsen-Spinat Curry", "Chickpea Spinach Curry", "Nohutlu Ispanak Köri"], ["Warmes veganes Curry mit planbaren Makros.", "Warm vegan curry with predictable macros.", "Makroları planlanabilir sıcak vegan köri."], ["vegan", "meal_prep"], 28, 3, [["chickpeas", 480], ["spinach", 240], ["tomato", 240], ["rice", 360]], "pan"),
  seed("vegan-power-chili", ["Veganes Power Chili", "Vegan Power Chili", "Vegan Güç Chili"], ["Sättigende Bowl für Vorbereitung und Recovery.", "Satisfying bowl for meal prep and recovery.", "Öğün hazırlığı ve toparlanma için doyurucu kase."], ["vegan", "meal_prep", "recovery"], 35, 4, [["beans", 600], ["lentils", 360], ["tomato", 400], ["vegetables", 320]], "soup"),
  seed("shrimp-edamame-noodles", ["Garnelen-Edamame Noodles", "Shrimp Edamame Noodles", "Karidesli Edamame Erişte"], ["Schnelle Proteinpfanne mit frischem Gemüse.", "Fast protein skillet with fresh vegetables.", "Taze sebzeli hızlı protein tavası."], ["quick", "high_protein"], 19, 2, [["shrimp", 320], ["soba", 340], ["edamame", 180], ["vegetables", 220]], "pan"),
  seed("turkey-meatballs-tomato", ["Putenbällchen in Tomate", "Turkey Meatballs in Tomato", "Domatesli Hindi Köfte"], ["Ofengericht mit hohem Proteinanteil.", "Oven meal with a high protein share.", "Yüksek proteinli fırın yemeği."], ["high_protein", "halal", "meal_prep"], 36, 3, [["turkey", 480], ["tomato", 420], ["pasta", 420], ["spinach", 150]], "oven"),
  seed("chicken-burrito-bowl", ["Chicken Burrito Bowl", "Chicken Burrito Bowl", "Tavuklu Burrito Kasesi"], ["Volumenreiche Bowl für lange Tage.", "High-volume bowl for long days.", "Uzun günler için hacimli kase."], ["high_protein", "meal_prep", "halal"], 26, 2, [["chicken", 320], ["rice", 320], ["beans", 240], ["avocado", 100], ["tomato", 160]], "bowl"),
  seed("falafel-hummus-plate", ["Falafel-Hummus Plate", "Falafel Hummus Plate", "Falafel Humus Tabağı"], ["Pflanzlicher Teller mit klarer Portionskontrolle.", "Plant-forward plate with clear portion control.", "Net porsiyon kontrollü bitkisel tabak."], ["vegan", "halal"], 20, 2, [["falafel", 220], ["hummus", 140], ["vegetables", 300], ["rye", 120]], "bowl"),
  seed("recovery-berry-smoothie", ["Recovery Beeren Smoothie", "Recovery Berry Smoothie", "Toparlanma Meyveli Smoothie"], ["Flüssige Option nach Training oder bei wenig Appetit.", "Drinkable option after training or with low appetite.", "Antrenman sonrası veya düşük iştahta içilebilir seçenek."], ["recovery", "high_protein", "quick"], 5, 1, [["milk", 250], ["berries", 160], ["banana", 100], ["whey", 30]], "blend"),
  seed("mango-skyr-shake", ["Mango-Skyr Shake", "Mango Skyr Shake", "Mangolu Skyr Shake"], ["Kühler Protein-Shake mit einfacher Zutatenliste.", "Cool protein shake with a short ingredient list.", "Kısa içerik listeli serin protein shake."], ["quick", "high_protein"], 5, 1, [["skyr", 250], ["mango", 180], ["milk", 150], ["whey", 20]], "blend"),
  seed("cocoa-banana-recovery-oats", ["Kakao-Bananen Recovery Oats", "Cocoa Banana Recovery Oats", "Kakaolu Muzlu Toparlanma Yulafı"], ["Warme Oats für Carbs und Protein nach Belastung.", "Warm oats for carbs and protein after training.", "Yük sonrası karbonhidrat ve protein için sıcak yulaf."], ["recovery", "high_protein"], 11, 1, [["oats", 70], ["banana", 120], ["milk", 220], ["whey", 25], ["cocoa", 8]], "pan"),
  seed("protein-yogurt-bark", ["Protein-Joghurt Bark", "Protein Yogurt Bark", "Protein Yoğurt Bark"], ["Gefrorener Snack für vorbereitete Portionen.", "Frozen snack for prepared portions.", "Önceden hazırlanan porsiyonlu donuk atıştırma."], ["high_protein", "meal_prep"], 10, 4, [["yogurt", 500], ["berries", 180], ["almond", 35]], "no_cook"),
  seed("date-almond-bites", ["Dattel-Mandel Bites", "Date Almond Bites", "Hurmalı Badem Topları"], ["Kleine Portionen für schnelle Trainingsenergie.", "Small portions for fast training energy.", "Hızlı antrenman enerjisi için küçük porsiyonlar."], ["vegan", "quick"], 12, 8, [["dates", 220], ["almond", 120], ["oats", 80], ["cocoa", 12]], "no_cook"),
  seed("cottage-cheese-wraps", ["Hüttenkäse Protein Wraps", "Cottage Cheese Protein Wraps", "Lor Peynirli Protein Lavaş"], ["Schnelle herzhafte Wraps für unterwegs.", "Fast savory wraps for on the go.", "Hareket halindeyken hızlı tuzlu dürüm."], ["quick", "high_protein"], 9, 2, [["wrap", 140], ["cottage", 300], ["spinach", 100], ["tomato", 140]], "no_cook"),
  seed("quick-egg-fried-rice", ["Quick Egg Fried Rice", "Quick Egg Fried Rice", "Hızlı Yumurtalı Pilav"], ["Restereis wird in wenigen Minuten zur Proteinmahlzeit.", "Leftover rice becomes a protein meal in minutes.", "Kalan pilav dakikalar içinde protein öğününe dönüşür."], ["quick", "vegetarian"], 14, 2, [["rice", 360], ["egg", 220], ["edamame", 160], ["vegetables", 240]], "pan"),
  seed("pesto-chicken-pasta", ["Pesto Chicken Pasta", "Pesto Chicken Pasta", "Pestolu Tavuk Makarna"], ["Komfort-Mahlzeit mit kontrollierter Pesto-Menge.", "Comfort meal with a controlled pesto portion.", "Kontrollü pesto porsiyonlu rahatlatıcı öğün."], ["high_protein", "meal_prep", "halal"], 24, 3, [["chicken", 420], ["pasta", 540], ["pesto", 75], ["tomato", 220]], "pan"),
  seed("sesame-salmon-soba", ["Sesam-Lachs Soba", "Sesame Salmon Soba", "Susamlı Somon Soba"], ["Recovery-orientierte Bowl mit Fisch und Soba.", "Recovery-oriented bowl with fish and soba.", "Balık ve soba ile toparlanma odaklı kase."], ["recovery", "high_protein"], 27, 2, [["salmon", 300], ["soba", 380], ["edamame", 140], ["broccoli", 220]], "pan"),
  seed("red-lentil-recovery-soup", ["Rote-Linsen Recovery Suppe", "Red Lentil Recovery Soup", "Kırmızı Mercimek Toparlanma Çorbası"], ["Warme, leicht portionierbare Suppe für ruhige Tage.", "Warm, easy-to-portion soup for quieter days.", "Sakin günler için sıcak ve kolay porsiyonlanan çorba."], ["vegan", "recovery", "meal_prep"], 32, 4, [["lentils", 640], ["tomato", 360], ["vegetables", 360], ["spinach", 180]], "soup"),
]

export function getRecipePreviews(locale: Locale, plan: PlanTier): RecipePreview[] {
  const unlocked = resolveProductCapabilities({ plan }).cookbook
  return seeds.map((recipe) => {
    const nutrition = recipeNutrition(recipe)
    return {
      slug: recipe.slug,
      title: recipe.title[locale],
      description: recipe.description[locale],
      image: recipeImage(recipe),
      tags: recipe.tags,
      minutes: recipe.minutes,
      servings: recipe.servings,
      ...nutrition,
      illustrativeImage: true,
      locked: !unlocked,
    }
  })
}

export function getRecipeDetail(locale: Locale, slug: string): RecipeDetail | null {
  const recipe = seeds.find((item) => item.slug === slug)
  if (!recipe) return null
  const ingredients = recipe.parts.map(([key, amount]) => buildIngredient(key, amount, locale))
  const nutrition = recipeNutrition(recipe)

  return {
    slug: recipe.slug,
    title: recipe.title[locale],
    description: recipe.description[locale],
    image: recipeImage(recipe),
    tags: recipe.tags,
    minutes: recipe.minutes,
    locked: false,
    servings: recipe.servings,
    ...nutrition,
    allergens: (recipe.allergens ?? []).map((item) => item[locale]),
    ingredients,
    steps: stepsFor(recipe.style, locale),
    illustrativeImage: true,
  }
}

function recipeNutrition(recipe: RecipeSeed) {
  const totals = recipe.parts.reduce((sum, [key, amount]) => {
    const item = foods[key]
    const factor = amount / 100
    return {
      calories: sum.calories + item.calories * factor,
      protein: sum.protein + item.protein * factor,
      carbs: sum.carbs + item.carbs * factor,
      fat: sum.fat + item.fat * factor,
    }
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 })

  return {
    calories: Math.round(totals.calories / recipe.servings),
    protein: Math.round(totals.protein / recipe.servings),
    carbs: Math.round(totals.carbs / recipe.servings),
    fat: Math.round(totals.fat / recipe.servings),
  }
}

function food(de: string, en: string, tr: string, calories: number, protein: number, carbs: number, fat: number) {
  return { name: { de, en, tr }, calories, protein, carbs, fat }
}

function seed(slug: string, title: [string, string, string], description: [string, string, string], tags: RecipeTag[], minutes: number, servings: number, parts: Array<[FoodKey, number]>, style: RecipeSeed["style"]): RecipeSeed {
  return { slug, title: { de: title[0], en: title[1], tr: title[2] }, description: { de: description[0], en: description[1], tr: description[2] }, tags, minutes, servings, parts, style }
}

function buildIngredient(key: FoodKey, amount: number, locale: Locale): RecipeIngredient {
  const item = foods[key]
  const factor = amount / 100
  return {
    name: item.name[locale],
    amount,
    unit: "g",
    calories: Math.round(item.calories * factor),
    protein: Number((item.protein * factor).toFixed(1)),
    carbs: Number((item.carbs * factor).toFixed(1)),
    fat: Number((item.fat * factor).toFixed(1)),
  }
}

function stepsFor(style: RecipeSeed["style"], locale: Locale) {
  const copy = {
    de: {
      prep: "Alle Zutaten abwiegen und vorbereiten.",
      bowl: "Die gegarten Zutaten gleichmäßig in einer Bowl anrichten.",
      pan: "Die Hauptzutaten in einer beschichteten Pfanne kontrolliert garen.",
      oven: "Auf einem Blech verteilen und im vorgeheizten Ofen vollständig garen.",
      blend: "Alle Zutaten cremig mixen und Konsistenz mit Wasser anpassen.",
      no_cook: "Alle Zutaten gründlich vermengen und direkt portionieren.",
      soup: "Zutaten sanft köcheln, bis sie weich sind, anschließend abschmecken.",
      finish: "In die angegebenen Portionen teilen und vor dem Essen prüfen.",
    },
    en: {
      prep: "Weigh and prepare every ingredient.",
      bowl: "Arrange the cooked ingredients evenly in a bowl.",
      pan: "Cook the main ingredients in a non-stick pan until done.",
      oven: "Spread on a tray and cook fully in a preheated oven.",
      blend: "Blend until smooth and adjust texture with water.",
      no_cook: "Combine all ingredients thoroughly and portion immediately.",
      soup: "Simmer gently until tender, then season to taste.",
      finish: "Divide into the stated servings and review before eating.",
    },
    tr: {
      prep: "Tüm malzemeleri tart ve hazırla.",
      bowl: "Pişmiş malzemeleri kaseye eşit şekilde yerleştir.",
      pan: "Ana malzemeleri yapışmaz tavada tamamen pişir.",
      oven: "Tepsiye yay ve önceden ısıtılmış fırında tamamen pişir.",
      blend: "Pürüzsüz olana kadar karıştır, kıvamı suyla ayarla.",
      no_cook: "Tüm malzemeleri iyice karıştır ve hemen porsiyonla.",
      soup: "Yumuşayana kadar hafifçe kaynat ve lezzetini ayarla.",
      finish: "Belirtilen porsiyonlara böl ve yemeden önce kontrol et.",
    },
  }[locale]
  return [copy.prep, copy[style], copy.finish]
}

function recipeImage(recipe: RecipeSeed) {
  return `/recipes/${recipe.slug}.png`
}
