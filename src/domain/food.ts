/**
 * Product nutrition lookup against Open Food Facts.
 *
 * Chosen because it is the one food database that a browser app can actually
 * use: it is free, open, needs no key, sends CORS headers, and covers Canadian
 * products. The only thing that leaves the device is the barcode number.
 *
 * Everything it returns is crowd-sourced, so it can be wrong or missing — which
 * is why the caller is told which fields came back rather than being handed
 * confident blanks.
 */

export interface FoodFacts {
  barcode: string
  name: string
  brand: string
  quantity: string
  imageUrl?: string
  servingSize?: string
  /** Per 100 g or 100 ml, which is how the database normalises everything. */
  per100: {
    energyKcal?: number
    carbs?: number
    sugars?: number
    fibre?: number
    protein?: number
    fat?: number
    saturatedFat?: number
    sodiumMg?: number
  }
  /** Open Food Facts' own A–E score, when the product has one. */
  nutriScore?: string
  found: boolean
}

const ENDPOINT = 'https://world.openfoodfacts.org/api/v2/product'

const FIELDS = [
  'product_name',
  'brands',
  'quantity',
  'serving_size',
  'image_front_small_url',
  'nutriscore_grade',
  'nutriments',
].join(',')

function num(value: unknown): number | undefined {
  const parsed = typeof value === 'string' ? Number(value) : value
  return typeof parsed === 'number' && Number.isFinite(parsed) ? Math.round(parsed * 10) / 10 : undefined
}

export async function lookupBarcode(barcode: string): Promise<FoodFacts> {
  const clean = barcode.replace(/\D/g, '')
  const empty: FoodFacts = {
    barcode: clean,
    name: '',
    brand: '',
    quantity: '',
    per100: {},
    found: false,
  }
  if (!clean) return empty

  const response = await fetch(`${ENDPOINT}/${clean}.json?fields=${FIELDS}`)
  if (!response.ok) return empty

  const json = (await response.json()) as {
    status?: number
    product?: Record<string, unknown>
  }
  const product = json.product
  if (json.status !== 1 || !product) return empty

  const n = (product.nutriments ?? {}) as Record<string, unknown>

  return {
    barcode: clean,
    name: String(product.product_name ?? '').trim(),
    brand: String(product.brands ?? '').split(',')[0].trim(),
    quantity: String(product.quantity ?? '').trim(),
    imageUrl: (product.image_front_small_url as string) || undefined,
    servingSize: (product.serving_size as string) || undefined,
    nutriScore: (product.nutriscore_grade as string)?.toUpperCase(),
    per100: {
      energyKcal: num(n['energy-kcal_100g']),
      carbs: num(n.carbohydrates_100g),
      sugars: num(n.sugars_100g),
      fibre: num(n.fiber_100g),
      protein: num(n.proteins_100g),
      fat: num(n.fat_100g),
      saturatedFat: num(n['saturated-fat_100g']),
      sodiumMg: num(n.sodium_100g) !== undefined ? Math.round((num(n.sodium_100g) ?? 0) * 1000) : undefined,
    },
    found: true,
  }
}

/**
 * Carbohydrate available to raise blood glucose, i.e. total carbs less fibre.
 * Widely used when carb counting; returns null unless both numbers are present,
 * because guessing one would produce a confidently wrong figure.
 */
export function availableCarbs(facts: FoodFacts): number | null {
  const { carbs, fibre } = facts.per100
  if (carbs === undefined) return null
  return Math.max(0, Math.round((carbs - (fibre ?? 0)) * 10) / 10)
}
