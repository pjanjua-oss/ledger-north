import type { Category, CategoryGroup } from './types'

/**
 * The category tree.
 *
 * Two things shape it. First, parents are selectable in their own right — you
 * can file something under "Utilities" without deciding which utility it was,
 * and drill down only when it matters. Second, household spending lives in the
 * same ledger as business spending but is marked `personal` and 0% deductible,
 * so reports can separate the two and never claim the wrong thing at tax time.
 */

interface Options {
  deductiblePct?: number
  parentId?: string
  scope?: Category['scope']
}

const cat = (
  id: string,
  label: string,
  group: CategoryGroup,
  emoji: string,
  options: Options = {},
): Category => ({
  id,
  label,
  group,
  emoji,
  deductiblePct: options.deductiblePct ?? (options.scope === 'personal' ? 0 : 100),
  parentId: options.parentId,
  scope: options.scope ?? 'business',
  builtIn: true,
})

/** Shorthand for a child of `parent`, inheriting its scope. */
const sub = (
  id: string,
  label: string,
  group: CategoryGroup,
  emoji: string,
  parentId: string,
  options: Options = {},
): Category => cat(id, label, group, emoji, { ...options, parentId })

export const CATEGORIES: Category[] = [
  /* ---------------- Travel ---------------- */
  cat('airfare', 'Airfare', 'Travel', '✈️'),
  cat('hotel', 'Hotel & Lodging', 'Travel', '🏨'),
  cat('taxi', 'Taxi & Rideshare', 'Travel', '🚕'),
  cat('transit', 'Transit & Rail', 'Travel', '🚆'),
  cat('meals', 'Meals & Entertainment', 'Travel', '🍽️', { deductiblePct: 50 }),
  cat('perdiem', 'Per Diem', 'Travel', '🧳'),

  /* ---------------- Vehicle ---------------- */
  cat('fuel', 'Fuel', 'Vehicle', '⛽'),
  sub('fuel-gas', 'Gasoline', 'Vehicle', '⛽', 'fuel'),
  sub('fuel-diesel', 'Diesel', 'Vehicle', '🛢️', 'fuel'),
  sub('fuel-ev', 'EV charging', 'Vehicle', '🔌', 'fuel'),

  cat('mileage', 'Mileage', 'Vehicle', '🛣️'),
  cat('parking', 'Parking & Tolls', 'Vehicle', '🅿️'),
  sub('parking-lot', 'Parking', 'Vehicle', '🅿️', 'parking'),
  sub('parking-toll', 'Tolls (407, bridges)', 'Vehicle', '🛂', 'parking'),

  cat('vehicle-maint', 'Vehicle Maintenance', 'Vehicle', '🔧'),
  sub('vehicle-car', 'Car maintenance', 'Vehicle', '🚗', 'vehicle-maint'),
  sub('vehicle-truck', 'Truck maintenance', 'Vehicle', '🛻', 'vehicle-maint'),
  sub('vehicle-van', 'Van & trailer', 'Vehicle', '🚐', 'vehicle-maint'),
  sub('vehicle-tires', 'Tires', 'Vehicle', '🛞', 'vehicle-maint'),
  sub('vehicle-oil', 'Oil & servicing', 'Vehicle', '🛢️', 'vehicle-maint'),
  sub('vehicle-wash', 'Car wash & detailing', 'Vehicle', '🧼', 'vehicle-maint'),
  cat('vehicle-lease', 'Vehicle Lease & Loan', 'Vehicle', '🚙'),
  cat('vehicle-insurance', 'Vehicle Insurance', 'Vehicle', '🛡️'),
  cat('vehicle-licence', 'Licence & Registration', 'Vehicle', '📋'),

  /* ---------------- Operating ---------------- */
  cat('office', 'Office Supplies', 'Operating', '📎'),
  cat('software', 'Software & Subscriptions', 'Operating', '💻'),

  cat('phone', 'Telephone & Internet', 'Operating', '📱'),
  sub('phone-mobile', 'Mobile / cell', 'Operating', '📱', 'phone'),
  sub('phone-landline', 'Landline', 'Operating', '☎️', 'phone'),
  sub('phone-internet', 'Internet', 'Operating', '🌐', 'phone'),
  sub('phone-longdistance', 'Long distance', 'Operating', '📞', 'phone'),
  sub('phone-hosting', 'Domain & hosting', 'Operating', '🖧', 'phone'),

  cat('utilities', 'Utilities', 'Operating', '💡'),
  sub('util-electricity', 'Electricity / Hydro', 'Operating', '⚡', 'utilities'),
  sub('util-gas', 'Natural gas (Enbridge)', 'Operating', '🔥', 'utilities'),
  sub('util-water', 'Water & sewer', 'Operating', '🚰', 'utilities'),
  sub('util-waste', 'Waste & recycling', 'Operating', '🗑️', 'utilities'),
  sub('util-heating', 'Heating oil & propane', 'Operating', '🛢️', 'utilities'),
  sub('util-security', 'Alarm & monitoring', 'Operating', '🔒', 'utilities'),

  cat('repairs', 'Repairs & Maintenance', 'Operating', '🛠️'),
  sub('repair-building', 'Building repairs', 'Operating', '🏗️', 'repairs'),
  sub('repair-equipment', 'Equipment repairs', 'Operating', '⚙️', 'repairs'),
  sub('repair-plumbing', 'Plumbing', 'Operating', '🚿', 'repairs'),
  sub('repair-electrical', 'Electrical', 'Operating', '💡', 'repairs'),
  sub('repair-hvac', 'HVAC', 'Operating', '🌡️', 'repairs'),
  sub('repair-cleaning', 'Cleaning & janitorial', 'Operating', '🧹', 'repairs'),
  sub('repair-landscaping', 'Landscaping & snow', 'Operating', '🌿', 'repairs'),

  cat('equipment', 'Equipment & Tools', 'Operating', '🧰'),
  sub('equip-tools', 'Hand & power tools', 'Operating', '🔨', 'equipment'),
  sub('equip-computer', 'Computers & hardware', 'Operating', '🖥️', 'equipment'),
  sub('equip-machinery', 'Machinery', 'Operating', '🏭', 'equipment'),
  sub('equip-rental', 'Equipment rental', 'Operating', '📦', 'equipment'),
  sub('equip-safety', 'Safety gear & PPE', 'Operating', '🦺', 'equipment'),

  cat('postage', 'Postage & Courier', 'Operating', '📦'),
  cat('advertising', 'Advertising & Promotion', 'Operating', '📣'),
  cat('bankfees', 'Bank & Merchant Fees', 'Operating', '🏦'),
  cat('insurance', 'Insurance', 'Operating', '🛡️'),
  cat('rent', 'Rent & Occupancy', 'Operating', '🏢'),
  cat('materials', 'Materials & Supplies', 'Operating', '🧱'),
  cat('subcontract', 'Subcontractors', 'Operating', '👷'),

  /* ---------------- People ---------------- */
  cat('proffees', 'Professional Fees', 'People', '⚖️'),
  cat('training', 'Training & Education', 'People', '🎓'),
  cat('duesfees', 'Dues & Memberships', 'People', '🎫'),
  cat('gifts', 'Client Gifts', 'People', '🎁'),
  cat('health', 'Health & Wellness', 'People', '🩺'),
  cat('wages', 'Wages & Contract Labour', 'People', '💼'),

  /* ---------------- Household (personal, not deductible) ---------------- */
  cat('groceries', 'Groceries', 'Household', '🛒', { scope: 'personal' }),
  sub('grocery-food', 'Food & drink', 'Household', '🥦', 'groceries', { scope: 'personal' }),
  sub('grocery-household', 'Household supplies', 'Household', '🧻', 'groceries', { scope: 'personal' }),
  sub('grocery-toiletries', 'Toiletries & personal care', 'Household', '🧴', 'groceries', { scope: 'personal' }),
  sub('grocery-baby', 'Baby & child supplies', 'Household', '🍼', 'groceries', { scope: 'personal' }),

  cat('home', 'Home', 'Household', '🏠', { scope: 'personal' }),
  sub('home-rent', 'Rent / mortgage', 'Household', '🔑', 'home', { scope: 'personal' }),
  sub('home-tax', 'Property tax', 'Household', '🧾', 'home', { scope: 'personal' }),
  sub('home-insurance', 'Home insurance', 'Household', '🛡️', 'home', { scope: 'personal' }),
  sub('home-repairs', 'Home repairs', 'Household', '🔨', 'home', { scope: 'personal' }),
  sub('home-furniture', 'Furniture & appliances', 'Household', '🛋️', 'home', { scope: 'personal' }),
  sub('home-garden', 'Garden & yard', 'Household', '🌱', 'home', { scope: 'personal' }),

  cat('home-utilities', 'Home Utilities', 'Household', '💡', { scope: 'personal' }),
  sub('homeutil-electricity', 'Electricity / Hydro', 'Household', '⚡', 'home-utilities', { scope: 'personal' }),
  sub('homeutil-gas', 'Natural gas (Enbridge)', 'Household', '🔥', 'home-utilities', { scope: 'personal' }),
  sub('homeutil-water', 'Water & sewer', 'Household', '🚰', 'home-utilities', { scope: 'personal' }),
  sub('homeutil-waste', 'Waste & recycling', 'Household', '🗑️', 'home-utilities', { scope: 'personal' }),
  sub('homeutil-internet', 'Internet & TV', 'Household', '🌐', 'home-utilities', { scope: 'personal' }),
  sub('homeutil-mobile', 'Mobile phone', 'Household', '📱', 'home-utilities', { scope: 'personal' }),

  cat('family', 'Family', 'Household', '👨‍👩‍👧', { scope: 'personal' }),
  sub('family-childcare', 'Childcare & daycare', 'Household', '🧸', 'family', { scope: 'personal' }),
  sub('family-school', 'School & tuition', 'Household', '🎒', 'family', { scope: 'personal' }),
  sub('family-activities', 'Kids activities', 'Household', '⚽', 'family', { scope: 'personal' }),
  sub('family-eldercare', 'Elder care', 'Household', '👵', 'family', { scope: 'personal' }),

  cat('personal-health', 'Health & Medical', 'Household', '🩺', { scope: 'personal' }),
  sub('phealth-pharmacy', 'Pharmacy', 'Household', '💊', 'personal-health', { scope: 'personal' }),
  sub('phealth-dental', 'Dental', 'Household', '🦷', 'personal-health', { scope: 'personal' }),
  sub('phealth-vision', 'Vision & glasses', 'Household', '👓', 'personal-health', { scope: 'personal' }),
  sub('phealth-therapy', 'Physio & therapy', 'Household', '💆', 'personal-health', { scope: 'personal' }),
  sub('phealth-fitness', 'Gym & fitness', 'Household', '🏋️', 'personal-health', { scope: 'personal' }),

  cat('personal-transport', 'Personal Transport', 'Household', '🚗', { scope: 'personal' }),
  sub('ptrans-fuel', 'Fuel (personal)', 'Household', '⛽', 'personal-transport', { scope: 'personal' }),
  sub('ptrans-payment', 'Car payment', 'Household', '🚙', 'personal-transport', { scope: 'personal' }),
  sub('ptrans-insurance', 'Car insurance', 'Household', '🛡️', 'personal-transport', { scope: 'personal' }),
  sub('ptrans-transit', 'Transit pass', 'Household', '🚌', 'personal-transport', { scope: 'personal' }),

  cat('dining', 'Dining Out', 'Household', '🍕', { scope: 'personal' }),
  cat('leisure', 'Leisure', 'Household', '🎬', { scope: 'personal' }),
  sub('leisure-streaming', 'Streaming & subscriptions', 'Household', '📺', 'leisure', { scope: 'personal' }),
  sub('leisure-hobbies', 'Hobbies', 'Household', '🎨', 'leisure', { scope: 'personal' }),
  sub('leisure-vacation', 'Vacation & travel', 'Household', '🏖️', 'leisure', { scope: 'personal' }),
  sub('leisure-events', 'Events & outings', 'Household', '🎟️', 'leisure', { scope: 'personal' }),

  cat('clothing', 'Clothing', 'Household', '👕', { scope: 'personal' }),
  cat('pets', 'Pets', 'Household', '🐾', { scope: 'personal' }),
  cat('giving', 'Gifts & Donations', 'Household', '🎁', { scope: 'personal' }),

  /* ---------------- Other ---------------- */
  cat('personal', 'Personal (non-deductible)', 'Other', '🏠', { scope: 'personal' }),
  cat('uncategorized', 'Uncategorized', 'Other', '❓'),
]

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((item) => [item.id, item]))

export const CATEGORY_GROUPS: CategoryGroup[] = [
  'Travel',
  'Vehicle',
  'Operating',
  'People',
  'Household',
  'Other',
]

export function categoryLabel(id: string): string {
  return CATEGORY_BY_ID.get(id)?.label ?? 'Uncategorized'
}

export function categoryEmoji(id: string): string {
  return CATEGORY_BY_ID.get(id)?.emoji ?? '❓'
}

/** "Utilities · Natural gas", for reports and anywhere the parent adds meaning. */
export function categoryPath(id: string): string {
  const category = CATEGORY_BY_ID.get(id)
  if (!category) return 'Uncategorized'
  const parent = category.parentId ? CATEGORY_BY_ID.get(category.parentId) : undefined
  return parent ? `${parent.label} · ${category.label}` : category.label
}

/** The category a report should roll this one up into. */
export function rootCategoryId(id: string): string {
  return CATEGORY_BY_ID.get(id)?.parentId ?? id
}

export function childrenOf(id: string): Category[] {
  return CATEGORIES.filter((item) => item.parentId === id && !item.archived)
}

export function isPersonal(id: string): boolean {
  return CATEGORY_BY_ID.get(id)?.scope === 'personal'
}

/** Top-level categories in a group; children are reached by expanding a parent. */
export function topLevelIn(group: CategoryGroup): Category[] {
  return CATEGORIES.filter((item) => item.group === group && !item.parentId && !item.archived)
}

/** Flat search across labels and their parent's label. */
export function searchCategories(query: string): Category[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  return CATEGORIES.filter((item) => {
    if (item.archived || item.id === 'uncategorized') return false
    return categoryPath(item.id).toLowerCase().includes(needle)
  }).slice(0, 40)
}
