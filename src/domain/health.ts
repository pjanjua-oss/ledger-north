/**
 * Body measurements and energy estimates for household members.
 *
 * Everything here is a standard published formula applied to numbers the user
 * typed. Two limits are built in deliberately rather than left to a footnote:
 *
 *  - Adult BMI categories do not apply to anyone under 18. Children are
 *    assessed on BMI-for-age percentile against a growth chart, which needs
 *    reference data and clinical interpretation, so this reports the number and
 *    refuses to categorise it.
 *  - A calorie estimate is a population average, not a prescription. It is an
 *    equation's output, not a target, and it says so wherever it is shown.
 */

export type Sex = 'female' | 'male' | 'unspecified'

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very-active'

export interface Person {
  id: string
  name: string
  /** ISO date, YYYY-MM-DD. */
  dateOfBirth: string
  heightCm: number
  weightKg: number
  /** The Mifflin-St Jeor equation takes a sex term; without it, no estimate. */
  sex: Sex
  activity: ActivityLevel
  note: string
  updatedAt: number
}

export const ACTIVITY_LEVELS: { id: ActivityLevel; label: string; hint: string; factor: number }[] =
  [
    { id: 'sedentary', label: 'Sedentary', hint: 'Desk work, little exercise', factor: 1.2 },
    { id: 'light', label: 'Lightly active', hint: 'Light exercise 1–3 days a week', factor: 1.375 },
    { id: 'moderate', label: 'Moderately active', hint: 'Exercise 3–5 days a week', factor: 1.55 },
    { id: 'active', label: 'Active', hint: 'Hard exercise 6–7 days a week', factor: 1.725 },
    {
      id: 'very-active',
      label: 'Very active',
      hint: 'Physical job or twice-daily training',
      factor: 1.9,
    },
  ]

export function ageOn(dateOfBirth: string, today: string): number | null {
  if (!dateOfBirth) return null
  const birth = new Date(dateOfBirth)
  const now = new Date(today)
  if (Number.isNaN(birth.getTime()) || Number.isNaN(now.getTime())) return null
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1
  return age >= 0 && age < 130 ? age : null
}

export function bmi(heightCm: number, weightKg: number): number | null {
  if (!heightCm || !weightKg || heightCm < 50 || heightCm > 260) return null
  if (weightKg < 2 || weightKg > 500) return null
  const metres = heightCm / 100
  return Math.round((weightKg / (metres * metres)) * 10) / 10
}

export interface BmiReading {
  value: number
  /** Null for anyone under 18 - adult categories genuinely do not apply. */
  category: string | null
  tone: 'info' | 'good' | 'warn'
  note: string
}

/** WHO adult categories. */
export function readBmi(value: number, age: number | null): BmiReading {
  if (age !== null && age < 18) {
    return {
      value,
      category: null,
      tone: 'info',
      note: 'Under 18, BMI is read against a growth chart as a percentile for age and sex, not against adult categories. Ask a doctor or nurse to plot it — the number alone means little here.',
    }
  }

  let category: string
  let tone: BmiReading['tone'] = 'info'
  if (value < 18.5) {
    category = 'Underweight'
    tone = 'warn'
  } else if (value < 25) {
    category = 'Healthy weight range'
    tone = 'good'
  } else if (value < 30) {
    category = 'Overweight range'
    tone = 'warn'
  } else {
    category = 'Obese range'
    tone = 'warn'
  }

  return {
    value,
    category,
    tone,
    note: 'BMI is a rough screen, not a diagnosis. It cannot tell muscle from fat, and health risk starts at lower BMI values for people of South Asian, Chinese, Japanese and some other backgrounds — around 23 rather than 25. Waist measurement and blood work tell a doctor far more.',
  }
}

/**
 * Mifflin-St Jeor resting energy expenditure, the equation most dietetic
 * guidance now uses. Returns null when sex is unspecified, because the equation
 * has no neutral form and inventing one would be making up a number.
 */
export function restingEnergy(person: Person, age: number | null): number | null {
  if (age === null || person.sex === 'unspecified') return null
  if (!person.heightCm || !person.weightKg) return null
  const base = 10 * person.weightKg + 6.25 * person.heightCm - 5 * age
  const value = person.sex === 'male' ? base + 5 : base - 161
  return value > 0 ? Math.round(value) : null
}

export function dailyEnergy(person: Person, age: number | null): number | null {
  const resting = restingEnergy(person, age)
  if (resting === null) return null
  const factor = ACTIVITY_LEVELS.find((level) => level.id === person.activity)?.factor ?? 1.2
  return Math.round(resting * factor)
}

/* ---------- unit helpers, since Canada uses both ---------- */

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54
  return { feet: Math.floor(totalInches / 12), inches: Math.round(totalInches % 12) }
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54 * 10) / 10
}

export function kgToLb(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10
}

export function lbToKg(lb: number): number {
  return Math.round((lb / 2.20462) * 10) / 10
}
