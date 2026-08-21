import type { Entry } from './types'
import type { Person } from './health'

/**
 * A few months of realistic entries, for seeing how the app looks with data in
 * it — and for showing it to someone without handing over real finances.
 *
 * Every generated record's id starts with SAMPLE_PREFIX, which is what makes
 * removal exact: it deletes precisely what it added and cannot touch a real
 * entry, however similar it looks.
 */

export const SAMPLE_PREFIX = 'sample-'

export function isSample(id: string): boolean {
  return id.startsWith(SAMPLE_PREFIX)
}

interface Spec {
  date: string
  merchant: string
  amount: number
  categoryId: string
  taxable?: boolean
  billable?: boolean
  km?: number
}

const SPECS: Spec[] = [
  // Two months back
  { date: '-2:05', merchant: 'Loblaws #1042', amount: 142.3, categoryId: 'grocery-food' },
  { date: '-2:07', merchant: 'Petro-Canada 0912', amount: 71.4, categoryId: 'fuel-gas' },
  { date: '-2:11', merchant: 'Tim Hortons #4471', amount: 9.85, categoryId: 'meals' },
  { date: '-2:14', merchant: 'Enbridge Gas', amount: 88.2, categoryId: 'homeutil-gas', taxable: false },
  { date: '-2:18', merchant: 'Toronto Hydro', amount: 132.55, categoryId: 'homeutil-electricity', taxable: false },
  { date: '-2:20', merchant: 'Costco Wholesale', amount: 287.55, categoryId: 'groceries' },
  { date: '-2:22', merchant: 'Staples Store 118', amount: 64.79, categoryId: 'office', billable: true },
  { date: '-2:28', merchant: 'Rogers Communications', amount: 118.64, categoryId: 'phone-mobile' },

  // Last month
  { date: '-1:03', merchant: 'Loblaws #1042', amount: 158.1, categoryId: 'grocery-food' },
  { date: '-1:06', merchant: 'Shell C56789', amount: 68.2, categoryId: 'fuel-gas' },
  { date: '-1:09', merchant: 'Mr Lube', amount: 129.99, categoryId: 'vehicle-oil' },
  { date: '-1:12', merchant: 'Impark Lot 442', amount: 18.0, categoryId: 'parking-lot' },
  { date: '-1:15', merchant: 'Enbridge Gas', amount: 74.1, categoryId: 'homeutil-gas', taxable: false },
  { date: '-1:16', merchant: 'Toronto Hydro', amount: 141.2, categoryId: 'homeutil-electricity', taxable: false },
  { date: '-1:19', merchant: 'Microsoft*Subscription', amount: 14.68, categoryId: 'software' },
  { date: '-1:21', merchant: 'Netflix', amount: 20.99, categoryId: 'leisure-streaming' },
  { date: '-1:21', merchant: 'Spotify', amount: 11.99, categoryId: 'leisure-streaming' },
  { date: '-1:25', merchant: 'Costco Wholesale #556', amount: 312.0, categoryId: 'groceries' },
  { date: '-1:26', merchant: 'Boston Pizza', amount: 62.4, categoryId: 'dining' },
  { date: '-1:29', merchant: 'Home Depot', amount: 214.55, categoryId: 'repair-building', billable: true },

  // This month
  { date: '0:02', merchant: 'Loblaws #1042', amount: 139.9, categoryId: 'grocery-food' },
  { date: '0:04', merchant: 'Petro-Canada 0912', amount: 74.85, categoryId: 'fuel-gas' },
  { date: '0:05', merchant: 'No Frills', amount: 58.0, categoryId: 'grocery-food' },
  { date: '0:07', merchant: 'Canadian Tire', amount: 96.32, categoryId: 'equip-tools', billable: true },
  { date: '0:08', merchant: 'Uber Canada/UberTrip', amount: 31.9, categoryId: 'taxi' },
  { date: '0:10', merchant: 'Marriott Hotels Ottawa', amount: 289.44, categoryId: 'hotel', billable: true },
  { date: '0:11', merchant: 'Air Canada', amount: 412.6, categoryId: 'airfare', billable: true },
  { date: '0:12', merchant: 'Tim Hortons #4471', amount: 12.45, categoryId: 'meals' },
  { date: '0:13', merchant: 'Shoppers Drug Mart', amount: 42.18, categoryId: 'phealth-pharmacy', taxable: false },
  { date: '0:14', merchant: 'Enbridge Gas', amount: 69.75, categoryId: 'homeutil-gas', taxable: false },
  { date: '0:15', merchant: 'Toronto Hydro', amount: 128.4, categoryId: 'homeutil-electricity', taxable: false },
  { date: '0:16', merchant: 'Sushi Bar', amount: 51.2, categoryId: 'dining' },
  { date: '0:17', merchant: 'PetSmart', amount: 78.44, categoryId: 'pets' },
  { date: '0:18', merchant: 'Office → Client site', amount: 92.16, categoryId: 'mileage', taxable: false, km: 128 },
  { date: '0:19', merchant: 'Staples Store 118', amount: 48.9, categoryId: 'office' },
]

/** "-1:15" means the 15th of last month, relative to `today`. */
function resolveDate(spec: string, today: string): string {
  const [offset, day] = spec.split(':')
  const [year, month] = today.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + Number(offset), Number(day)))
  return date.toISOString().slice(0, 10)
}

export function sampleEntries(today: string): Entry[] {
  const now = Date.now()
  return SPECS.map((spec, index) => {
    const total = Math.round(spec.amount * 100)
    const rate = spec.taxable === false ? 0 : 0.13
    const net = rate ? Math.round(total / (1 + rate)) : total
    const tax = total - net

    return {
      id: `${SAMPLE_PREFIX}${index}`,
      kind: spec.km ? 'mileage' : 'expense',
      date: resolveDate(spec.date, today),
      merchant: spec.merchant,
      note: '',
      categoryId: spec.categoryId,
      categorySource: 'auto',
      paymentMethod: index % 4 === 0 ? 'mastercard' : index % 3 === 0 ? 'debit' : 'visa',
      province: 'ON',
      total,
      taxRecoverable: rate ? tax : 0,
      taxOther: 0,
      net,
      billable: Boolean(spec.billable),
      reimbursed: false,
      createdAt: now + index,
      updatedAt: now + index,
      ...(spec.km ? { mileage: { km: spec.km, ratePerKm: 72, from: 'Office', to: 'Client site' } } : {}),
    }
  })
}

export function samplePeople(): Person[] {
  const now = Date.now()
  return [
    {
      id: `${SAMPLE_PREFIX}p1`,
      name: 'Sample adult',
      dateOfBirth: '1984-03-12',
      heightCm: 165,
      weightKg: 68,
      sex: 'female',
      activity: 'light',
      note: 'Example profile — remove with the rest of the sample data.',
      updatedAt: now,
    },
    {
      id: `${SAMPLE_PREFIX}p2`,
      name: 'Sample child',
      dateOfBirth: '2013-09-02',
      heightCm: 148,
      weightKg: 41,
      sex: 'male',
      activity: 'active',
      note: 'Shows how BMI is handled for under-18s.',
      updatedAt: now,
    },
  ]
}
