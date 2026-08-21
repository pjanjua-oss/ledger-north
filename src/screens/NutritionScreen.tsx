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

interface Props {
  onBack: () => void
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

export function NutritionScreen({ onBack }: Props) {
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

      <div className="card">
        <h2>Look up a product</h2>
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
