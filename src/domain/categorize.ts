import type { LearnedRule } from './types'

/**
 * Auto-categorization.
 *
 * Two layers, checked in order:
 *   1. What the user has taught this device (merchant fingerprint -> category).
 *   2. A built-in keyword table of Canadian merchants and generic terms.
 *
 * Layer 1 always wins, so one correction permanently retrains the merchant.
 */

export interface Suggestion {
  categoryId: string
  confidence: number
  reason: string
  source: 'learned' | 'keyword' | 'none'
}

/**
 * Reduce a merchant string to a stable fingerprint: lowercase, strip the card
 * terminal noise (store numbers, dates, reference ids, POS prefixes) that makes
 * every visit to the same shop look like a different merchant.
 */
export function merchantKey(raw: string): string {
  return raw
    .toLowerCase()
    // Drop apostrophes outright rather than splitting on them, so "Joe's" and
    // the terminal's "JOES" reduce to the same fingerprint.
    .replace(/['’`]/g, '')
    .replace(/[#*]+\s*\d+/g, ' ')
    .replace(/\b(pos|purchase|debit|visa|mastercard|interac|sq|sp|tst|pp)\b[\s*-]*/g, ' ')
    .replace(/\b\d[\d\-/.]{2,}\b/g, ' ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 3)
    .join(' ')
}

interface KeywordRule {
  terms: string[]
  categoryId: string
  confidence: number
}

const RULES: KeywordRule[] = [
  // Travel
  { categoryId: 'airfare', confidence: 0.95, terms: ['air canada', 'westjet', 'porter airlines', 'flair air', 'lynx air', 'air transat', 'expedia', 'kayak', 'aircanada', 'united airlines', 'delta air', 'american airlines', 'airline', 'airport improvement'] },
  { categoryId: 'hotel', confidence: 0.94, terms: ['marriott', 'hilton', 'holiday inn', 'best western', 'fairmont', 'delta hotel', 'sheraton', 'westin', 'hyatt', 'four seasons', 'airbnb', 'booking.com', 'hotels.com', 'motel', 'hostel', 'inn &', ' hotel', 'hotel '] },
  // Card terminals write Uber as "UBER CANADA/UBERTRIP" or "UBER CANADA/UBEREATS";
  // the food one is listed under meals with a longer term so it wins the
  // longest-match sort against the generic "uber canada".
  { categoryId: 'taxi', confidence: 0.93, terms: ['uber canada/ubertrip', 'ubertrip', 'uber trip', 'uber *trip', 'uber canada', 'uber bv', 'lyft', 'taxi', 'beck taxi', 'co-op cabs', 'diamond taxi', 'yellow cab', 'limo', 'ride share'] },
  { categoryId: 'transit', confidence: 0.92, terms: ['via rail', 'go transit', 'presto', 'ttc', 'oc transpo', 'translink', 'stm ', 'exo ', 'compass card', 'amtrak', 'greyhound', 'megabus', 'flixbus'] },
  { categoryId: 'meals', confidence: 0.9, terms: ['tim hortons', 'starbucks', 'mcdonald', 'subway', 'a&w', 'wendy', 'burger king', 'harvey', 'swiss chalet', 'boston pizza', 'the keg', 'earls', 'cactus club', 'moxies', 'kelsey', 'montana', 'st-hubert', 'pizza', 'sushi', 'restaurant', 'resto', 'bistro', 'cafe', 'café', 'coffee', 'bar &', 'pub', 'grill', 'kitchen', 'doordash', 'uber canada/ubereats', 'uber *eats', 'uber eats', 'ubereats', 'skipthedishes', 'skip the dishes', 'foodora', 'catering', 'bakery', 'deli', 'diner', 'tavern', 'brewery', 'lcbo', 'beer store', 'saq'] },

  // Vehicle
  { categoryId: 'fuel', confidence: 0.94, terms: ['petro-canada', 'petro canada', 'petrocan', 'esso', 'shell', 'husky', 'chevron', 'ultramar', 'irving oil', 'mobil', 'pioneer energy', 'canadian tire gas', 'costco gas', 'circle k', 'couche-tard', 'gas bar', 'fuel stop', 'flying j', 'supercharger', 'ev charge', 'chargepoint', 'flo network'] },
  { categoryId: 'parking', confidence: 0.93, terms: ['impark', 'green p', 'precise park', 'indigo park', 'parking', 'parkade', 'park+', 'honk mobile', 'hangtag', 'toll', '407 etr', 'etr express', 'confederation bridge'] },
  { categoryId: 'vehicle-maint', confidence: 0.88, terms: ['jiffy lube', 'mr lube', 'midas', 'kal tire', 'ok tire', 'oil change', 'auto repair', 'car wash', 'napa auto', 'partsource', 'muffler', 'transmission'] },

  // Operating
  { categoryId: 'office', confidence: 0.9, terms: ['staples', 'office depot', 'grand & toy', 'dollarama', 'walmart', 'costco wholesale', 'stationery', 'office supply'] },
  { categoryId: 'software', confidence: 0.94, terms: ['microsoft', 'msft', 'adobe', 'google *', 'google workspace', 'github', 'gitlab', 'openai', 'anthropic', 'claude.ai', 'dropbox', 'zoom.us', 'slack', 'notion', 'figma', 'canva', 'atlassian', 'quickbooks', 'intuit', 'xero', 'sage ', 'wave hq', 'apple.com/bill', 'itunes', 'godaddy', 'namecheap', 'cloudflare', 'aws', 'amazon web services', 'digitalocean', 'vercel', 'netlify', 'squarespace', 'wix', 'shopify', 'mailchimp', 'hubspot', 'salesforce', 'subscription', 'saas'] },
  { categoryId: 'phone', confidence: 0.93, terms: ['rogers', 'bell canada', 'bell mobility', 'telus', 'fido', 'koodo', 'virgin plus', 'freedom mobile', 'chatr', 'public mobile', 'shaw', 'videotron', 'cogeco', 'eastlink', 'starlink', 'teksavvy'] },
  { categoryId: 'postage', confidence: 0.93, terms: ['canada post', 'purolator', 'fedex', 'ups store', 'ups*', 'dhl', 'stallion express', 'netparcel', 'shipping', 'courier', 'postage'] },
  { categoryId: 'advertising', confidence: 0.92, terms: ['facebook ads', 'meta platforms', 'google ads', 'adwords', 'linkedin ads', 'instagram ads', 'tiktok ads', 'yelp ads', 'kijiji', 'indeed advertising', 'promotional', 'signage', 'vistaprint', '4imprint'] },
  { categoryId: 'bankfees', confidence: 0.9, terms: ['monthly plan fee', 'service charge', 'account fee', 'overdraft', 'nsf fee', 'interac e-transfer fee', 'wire fee', 'stripe', 'square inc', 'paypal fee', 'merchant fee', 'moneris', 'helcim', 'foreign exchange fee', 'fx fee'] },
  { categoryId: 'insurance', confidence: 0.9, terms: ['intact insurance', 'aviva', 'desjardins insurance', 'wawanesa', 'co-operators', 'belairdirect', 'td insurance', 'sun life', 'manulife', 'canada life', 'insurance premium', 'assurance'] },
  { categoryId: 'rent', confidence: 0.88, terms: ['property management', 'rent payment', 'lease payment', 'regus', 'wework', 'iq offices', 'coworking', 'storage unit', 'public storage', 'u-haul storage'] },
  { categoryId: 'utilities', confidence: 0.9, terms: ['hydro one', 'toronto hydro', 'bc hydro', 'hydro-quebec', 'hydro quebec', 'epcor', 'enmax', 'fortis', 'enbridge', 'saskpower', 'saskenergy', 'nb power', 'nova scotia power', 'manitoba hydro', 'atco gas', 'water bill', 'waste management'] },
  { categoryId: 'repairs', confidence: 0.85, terms: ['home depot', 'rona', 'lowes', 'canadian tire', 'home hardware', 'princess auto', 'plumbing', 'electrician', 'hvac', 'handyman', 'janitorial', 'cleaning service'] },
  { categoryId: 'equipment', confidence: 0.85, terms: ['best buy', 'newegg', 'memory express', 'canada computers', 'apple store', 'dell canada', 'lenovo', 'hp store', 'tool rental', 'rent-all'] },

  // People
  { categoryId: 'proffees', confidence: 0.9, terms: ['law office', 'llp', 'barrister', 'notary', 'cpa ', 'chartered professional', 'accounting', 'bookkeeping', 'consulting', 'legal fees', 'paralegal'] },
  { categoryId: 'training', confidence: 0.9, terms: ['udemy', 'coursera', 'linkedin learning', 'pluralsight', 'skillshare', 'masterclass', 'conference', 'seminar', 'workshop', 'certification', 'exam fee', 'tuition', 'course'] },
  { categoryId: 'duesfees', confidence: 0.88, terms: ['membership', 'annual dues', 'chamber of commerce', 'bni ', 'association fee', 'licence renewal', 'license renewal', 'professional dues'] },
  { categoryId: 'gifts', confidence: 0.85, terms: ['gift card', 'giftcard', 'flower', 'florist', 'edible arrangements', 'gift basket', 'client gift'] },
  { categoryId: 'health', confidence: 0.85, terms: ['pharmacy', 'shoppers drug', 'rexall', 'jean coutu', 'dentist', 'dental', 'physio', 'chiropract', 'massage therapy', 'optometrist', 'medical clinic', 'walk-in clinic'] },

  { categoryId: 'personal', confidence: 0.7, terms: ['netflix', 'spotify', 'disney+', 'crave', 'prime video', 'playstation', 'xbox', 'steam games', 'nintendo'] },
]

/** Longest term first so "canadian tire gas" beats "canadian tire". */
const FLAT_RULES = RULES.flatMap((rule) =>
  rule.terms.map((term) => ({ term, categoryId: rule.categoryId, confidence: rule.confidence })),
).sort((a, b) => b.term.length - a.term.length)

export function suggestCategory(
  merchant: string,
  note: string,
  learned: LearnedRule[],
): Suggestion {
  const haystack = `${merchant} ${note}`.toLowerCase().trim()
  if (!haystack) return { categoryId: 'uncategorized', confidence: 0, reason: '', source: 'none' }

  const key = merchantKey(merchant)
  if (key) {
    const exact = learned.find((rule) => rule.key === key)
    if (exact) {
      return {
        categoryId: exact.categoryId,
        // More corrections on the same merchant -> more confidence, capped.
        confidence: Math.min(0.99, 0.85 + exact.hits * 0.03),
        reason: `You've filed "${key}" here ${exact.hits} time${exact.hits === 1 ? '' : 's'}`,
        source: 'learned',
      }
    }
    // A shorter learned key contained in this merchant still counts (e.g. the
    // user taught "esso" and the terminal wrote "esso circle k 4471").
    const partial = learned
      .filter((rule) => rule.key.length >= 4 && key.includes(rule.key))
      .sort((a, b) => b.key.length - a.key.length)[0]
    if (partial) {
      return {
        categoryId: partial.categoryId,
        confidence: 0.82,
        reason: `Matches what you taught for "${partial.key}"`,
        source: 'learned',
      }
    }
  }

  const hit = FLAT_RULES.find((rule) => haystack.includes(rule.term))
  if (hit) {
    return {
      categoryId: hit.categoryId,
      confidence: hit.confidence,
      reason: `Matched "${hit.term.trim()}"`,
      source: 'keyword',
    }
  }

  return { categoryId: 'uncategorized', confidence: 0, reason: 'No match yet', source: 'none' }
}

/** Fold a saved entry back into the learned table. */
export function learnFrom(existing: LearnedRule[], merchant: string, categoryId: string): LearnedRule[] {
  const key = merchantKey(merchant)
  if (!key || categoryId === 'uncategorized') return existing
  const now = Date.now()
  const found = existing.find((rule) => rule.key === key)
  if (!found) return [...existing, { key, categoryId, hits: 1, updatedAt: now }]
  return existing.map((rule) =>
    rule.key !== key
      ? rule
      : {
          ...rule,
          categoryId,
          // Correcting to a different category resets the count rather than
          // fighting the old one for several entries.
          hits: rule.categoryId === categoryId ? rule.hits + 1 : 1,
          updatedAt: now,
        },
  )
}
