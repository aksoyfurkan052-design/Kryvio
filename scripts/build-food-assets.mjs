import fs from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

const root = process.cwd()
const atlasRoot = path.join(root, "artifacts", "v39-food-vision", "atlases")
const ingredientRoot = path.join(root, "public", "foods", "ingredients")
const categoryRoot = path.join(root, "public", "foods", "categories")

const atlases = [
  {
    file: "proteins.png",
    output: ingredientRoot,
    keys: ["chicken", "turkey", "beef", "salmon", "tuna", "shrimp", "egg", "greek-yogurt", "skyr", "cottage", "yogurt", "milk", "feta", "whey", "tofu", "edamame"],
  },
  {
    file: "staples.png",
    output: ingredientRoot,
    keys: ["lentils", "chickpeas", "beans", "bulgur", "couscous", "quinoa", "rice", "pasta", "soba", "oats", "potato", "sweet-potato", "wholegrain-bread", "rye", "wrap", "falafel"],
  },
  {
    file: "produce.png",
    output: ingredientRoot,
    keys: ["almond", "apple", "avocado", "banana", "berries", "broccoli", "cocoa", "dates", "hummus", "mango", "olive-oil", "pesto", "spinach", "tomato", "vegetables"],
  },
  {
    file: "categories.png",
    output: categoryRoot,
    keys: ["meat", "poultry", "fish", "dairy", "egg", "grain", "vegetable", "fruit", "oil", "legume", "drink", "snack", "supplement", "prepared_meal"],
  },
]

await Promise.all([fs.mkdir(ingredientRoot, { recursive: true }), fs.mkdir(categoryRoot, { recursive: true })])

for (const atlas of atlases) {
  const input = path.join(atlasRoot, atlas.file)
  const metadata = await sharp(input).metadata()
  if (!metadata.width || metadata.width !== metadata.height) throw new Error(`Invalid square atlas: ${atlas.file}`)
  const cell = metadata.width / 4
  const crop = Math.floor(cell - 14)
  for (const [index, key] of atlas.keys.entries()) {
    const column = index % 4
    const row = Math.floor(index / 4)
    const left = Math.round(column * cell + (cell - crop) / 2)
    const top = Math.round(row * cell + (cell - crop) / 2)
    await sharp(input)
      .extract({ left, top, width: crop, height: crop })
      .resize(512, 512, { fit: "cover" })
      .webp({ quality: 84, effort: 5 })
      .toFile(path.join(atlas.output, `${key}.webp`))
  }
}

console.log(`Built ${atlases.reduce((sum, atlas) => sum + atlas.keys.length, 0)} Kryvio food visuals.`)
