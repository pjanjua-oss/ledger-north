/**
 * A general nutrition reference, with a diabetes-aware slant.
 *
 * Two deliberate limits. First, this is general education drawn from published
 * Diabetes Canada guidance — it is not tailored to anyone, because carbohydrate
 * targets, medication and blood-glucose goals are individual and come from a
 * person's own diabetes care team. Second, the app records what was *spent*,
 * not what was *eaten*: a grocery receipt is one line and one amount, so
 * nothing here analyses the ledger or infers a diet from it. Pretending
 * otherwise would be the harmful version of this feature.
 *
 * What it does offer: the plate method, how to actually read a Canadian
 * Nutrition Facts panel, and a per-product lookup against Open Food Facts.
 */

import { useState } from 'react'
import { BarcodeScanner } from '../components/BarcodeScanner'
import { availableCarbs, lookupBarcode, type FoodFacts } from '../domain/food'

interface Props {
  onBack: () => void
  onOpenFamily: () => void
}

function openFoodFactsSearch(term: string): string {
  return `https://ca.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    term,
  )}&search_simple=1&action=process`
}

const PLATE = [
  {
    portion: 'Half your plate',
    what: 'Non-starchy vegetables',
    detail: 'Broccoli, peppers, salad greens, carrots, cauliflower, green beans',
    emoji: '🥦',
  },
  {
    portion: 'A quarter',
    what: 'Protein',
    detail: 'Fish, chicken, eggs, tofu, beans and lentils, lean meat',
    emoji: '🐟',
  },
  {
    portion: 'A quarter',
    what: 'Carbohydrate foods',
    detail: 'Whole grains, potato, rice, pasta, bread, fruit, milk and yogurt',
    emoji: '🌾',
  },
]

const LABEL_TIPS = [
  {
    title: 'Start with the serving size',
    detail:
      'Every number on the panel is for that serving, which is often smaller than what people actually eat. Double the serving, double everything.',
  },
  {
    title: 'Total Carbohydrate is the number that matters most',
    detail:
      'Not "Sugars" on its own. Starch counts too — a plain bagel has little sugar and a lot of carbohydrate.',
  },
  {
    title: 'Fibre is your friend',
    detail:
      'Higher fibre generally means a slower rise in blood glucose. In Canada, 4 g or more per serving is a good marker.',
  },
  {
    title: 'Use the % Daily Value as a quick read',
    detail: '5% or less is a little, 15% or more is a lot. Handy for sodium and saturated fat.',
  },
  {
    title: 'Watch for sugar under other names',
    detail:
      'Glucose-fructose, dextrose, maltose, cane juice, honey and syrups are all added sugars in the ingredient list.',
  },
]

const SHOPPING = [
  'Shop the perimeter first — produce, dairy and protein tend to sit around the edges.',
  'Buy vegetables however you will actually eat them; frozen is nutritionally fine and often cheaper.',
  'Compare two similar products on Total Carbohydrate and fibre per serving, not on price alone.',
  'Whole fruit over juice — the fibre changes how quickly the sugar arrives.',
  'Canned beans and lentils are inexpensive protein with fibre; rinse them to cut the sodium.',
]

export function NutritionScreen({ onBack, onOpenFamily }: Props) {
  const [scanning, setScanning] = useState(false)
  const [product, setProduct] = useState<FoodFacts | null>(null)
  const [lookupError, setLookupError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleCode(code: string) {
    setScanning(false)
    setBusy(true)
    setLookupError('')
    setProduct(null)
    try {
      const facts = await lookupBarcode(code)
      if (!facts.found) {
        setLookupError(
          `Barcode ${code} isn't in Open Food Facts. It's a community database, so plenty of products are missing — you can add it on their site.`,
        )
      } else {
        setProduct(facts)
      }
    } catch {
      setLookupError('Could not reach Open Food Facts. Check the connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen">
      <div className="card">
        <h2>Nutrition guide</h2>
        <p className="tiny warn-note" style={{ marginTop: 0 }}>
          <b>General information only.</b> This is public guidance from Diabetes Canada, not
          advice for your situation. Your carbohydrate targets, medication and blood-glucose
          goals belong to you and your diabetes care team — a doctor, nurse educator or
          registered dietitian. Nothing here should change what they have told you, and this
          app never sees your health information.
        </p>
      </div>

      <div className="card">
        <h2>The plate method</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Diabetes Canada's simplest starting point — no counting or weighing, just
          proportions on a 9-inch plate.
        </p>
        {PLATE.map((row) => (
          <div className="suggestion" key={row.what}>
            <span className="suggestion-icon">{row.emoji}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="suggestion-title">
                {row.portion} — {row.what}
              </div>
              <div className="tiny muted">{row.detail}</div>
            </div>
          </div>
        ))}
        <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
          Water or an unsweetened drink alongside.
        </p>
      </div>

      <div className="card">
        <h2>Reading a Nutrition Facts label</h2>
        {LABEL_TIPS.map((tip) => (
          <div key={tip.title} style={{ padding: '9px 0', borderBottom: '1px solid var(--line-soft)' }}>
            <div className="suggestion-title">{tip.title}</div>
            <div className="tiny muted">{tip.detail}</div>
          </div>
        ))}
      </div>

      {scanning && (
        <BarcodeScanner onDetected={(code) => void handleCode(code)} onClose={() => setScanning(false)} />
      )}

      <div className="card">
        <h2>Scan a product</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Point the camera at the barcode on a package. Only the barcode number is sent, and
          only to Open Food Facts.
        </p>
        <button type="button" className="btn primary block" onClick={() => setScanning(true)}>
          📷 Scan a barcode
        </button>
        {busy && (
          <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
            Looking it up…
          </p>
        )}
        {lookupError && (
          <p className="tiny warn-note" style={{ marginBottom: 0, marginTop: 10 }}>
            {lookupError}
          </p>
        )}
      </div>

      {product && (
        <div className="card">
          <div className="spread" style={{ marginBottom: 10 }}>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 650 }}>
                {product.name || 'Unnamed product'}
              </span>
              <span className="tiny muted">
                {[product.brand, product.quantity].filter(Boolean).join(' · ') || product.barcode}
              </span>
            </span>
            {product.imageUrl && (
              <img
                src={product.imageUrl}
                alt=""
                width={52}
                height={52}
                style={{ borderRadius: 10, objectFit: 'cover', flex: 'none' }}
              />
            )}
          </div>

          <div className="taxgrid">
            {product.per100.energyKcal !== undefined && (
              <>
                <span className="k">Energy</span>
                <span className="v">{product.per100.energyKcal} kcal</span>
              </>
            )}
            {product.per100.carbs !== undefined && (
              <>
                <span className="k">Total carbohydrate</span>
                <span className="v">{product.per100.carbs} g</span>
              </>
            )}
            {product.per100.fibre !== undefined && (
              <>
                <span className="k">Fibre</span>
                <span className="v">{product.per100.fibre} g</span>
              </>
            )}
            {availableCarbs(product) !== null && (
              <>
                <span className="k total">Carbs less fibre</span>
                <span className="v total">{availableCarbs(product)} g</span>
              </>
            )}
            {product.per100.sugars !== undefined && (
              <>
                <span className="k">of which sugars</span>
                <span className="v">{product.per100.sugars} g</span>
              </>
            )}
            {product.per100.protein !== undefined && (
              <>
                <span className="k">Protein</span>
                <span className="v">{product.per100.protein} g</span>
              </>
            )}
            {product.per100.fat !== undefined && (
              <>
                <span className="k">Fat</span>
                <span className="v">{product.per100.fat} g</span>
              </>
            )}
            {product.per100.sodiumMg !== undefined && (
              <>
                <span className="k">Sodium</span>
                <span className="v">{product.per100.sodiumMg} mg</span>
              </>
            )}
          </div>

          <p className="tiny muted" style={{ marginTop: 10, marginBottom: 0 }}>
            Per 100 g or 100 ml.
            {product.servingSize ? ` The package serving is ${product.servingSize}.` : ''} Figures
            are crowd-sourced and can be out of date — the panel on the package wins.
          </p>
        </div>
      )}

      <div className="card">
        <h2>Household &amp; BMI</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Height, weight and date of birth for each person, with BMI and an estimate of daily
          energy needs.
        </p>
        <button type="button" className="btn block" onClick={onOpenFamily}>
          👨‍👩‍👧 Open household
        </button>
      </div>

      <div className="card">
        <h2>Search by name</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Open Food Facts is a free, open database of packaged foods including Canadian
          products. Search it for the actual panel on something you buy.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const input = event.currentTarget.elements.namedItem('q') as HTMLInputElement
            const term = input.value.trim()
            if (term) window.open(openFoodFactsSearch(term), '_blank')
          }}
        >
          <label className="field">
            <span>Product name or brand</span>
            <input name="q" placeholder="e.g. whole wheat bread" />
          </label>
          <button type="submit" className="btn primary block">
            🔎 Search Open Food Facts
          </button>
        </form>
        <p className="tiny muted" style={{ marginBottom: 0, marginTop: 10 }}>
          This opens their website in a new tab. The app sends nothing — only the words you
          type go into the search.
        </p>
      </div>

      <div className="card">
        <h2>Shopping with this in mind</h2>
        {SHOPPING.map((line) => (
          <p className="tiny" key={line} style={{ margin: '0 0 8px' }}>
            • {line}
          </p>
        ))}
      </div>

      <div className="card">
        <h2>Where to get real guidance</h2>
        <p className="tiny muted" style={{ marginTop: 0 }}>
          Diabetes Canada publishes free meal planning resources and can point you to a
          registered dietitian. In most provinces you can also speak to a dietitian at no cost
          through your provincial health line.
        </p>
        <button
          type="button"
          className="btn block"
          onClick={() => window.open('https://www.diabetes.ca/nutrition---fitness', '_blank')}
        >
          Open Diabetes Canada nutrition resources
        </button>
      </div>

      <button type="button" className="btn ghost block" onClick={onBack}>
        Back
      </button>
    </div>
  )
}
