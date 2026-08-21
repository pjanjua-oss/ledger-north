import type { Category } from './types'

const c = (
  id: string,
  label: string,
  group: Category['group'],
  emoji: string,
  deductiblePct = 100,
): Category => ({ id, label, group, emoji, deductiblePct, builtIn: true })

export const CATEGORIES: Category[] = [
  c('airfare', 'Airfare', 'Travel', '✈️'),
  c('hotel', 'Hotel & Lodging', 'Travel', '🏨'),
  c('taxi', 'Taxi & Rideshare', 'Travel', '🚕'),
  c('transit', 'Transit & Rail', 'Travel', '🚆'),
  c('meals', 'Meals & Entertainment', 'Travel', '🍽️', 50),
  c('perdiem', 'Per Diem', 'Travel', '🧳'),

  c('fuel', 'Fuel', 'Vehicle', '⛽'),
  c('mileage', 'Mileage', 'Vehicle', '🛣️'),
  c('parking', 'Parking & Tolls', 'Vehicle', '🅿️'),
  c('vehicle-maint', 'Vehicle Maintenance', 'Vehicle', '🔧'),

  c('office', 'Office Supplies', 'Operating', '📎'),
  c('software', 'Software & Subscriptions', 'Operating', '💻'),
  c('phone', 'Telephone & Internet', 'Operating', '📱'),
  c('postage', 'Postage & Courier', 'Operating', '📦'),
  c('advertising', 'Advertising & Promotion', 'Operating', '📣'),
  c('bankfees', 'Bank & Merchant Fees', 'Operating', '🏦'),
  c('insurance', 'Insurance', 'Operating', '🛡️'),
  c('rent', 'Rent & Occupancy', 'Operating', '🏢'),
  c('utilities', 'Utilities', 'Operating', '💡'),
  c('repairs', 'Repairs & Maintenance', 'Operating', '🛠️'),
  c('equipment', 'Equipment & Tools', 'Operating', '🧰'),

  c('proffees', 'Professional Fees', 'People', '⚖️'),
  c('training', 'Training & Education', 'People', '🎓'),
  c('duesfees', 'Dues & Memberships', 'People', '🎫'),
  c('gifts', 'Client Gifts', 'People', '🎁'),
  c('health', 'Health & Wellness', 'People', '🩺'),

  c('personal', 'Personal (non-deductible)', 'Other', '🏠', 0),
  c('uncategorized', 'Uncategorized', 'Other', '❓'),
]

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((cat) => [cat.id, cat]))

export function categoryLabel(id: string): string {
  return CATEGORY_BY_ID.get(id)?.label ?? 'Uncategorized'
}

export function categoryEmoji(id: string): string {
  return CATEGORY_BY_ID.get(id)?.emoji ?? '❓'
}
