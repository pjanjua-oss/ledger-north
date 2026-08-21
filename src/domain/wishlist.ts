/**
 * The wish list: what the person using this app wants it to do next.
 *
 * The app has no server, so a request typed on someone else's phone cannot
 * reach you on its own. It is stored on their device and sent deliberately —
 * they tap Send and pick email, Messages, or anything else in the share sheet.
 * That keeps the "no network, no account" promise intact and still gets the
 * feedback back to whoever is maintaining the app.
 */

export type WishStatus = 'open' | 'sent' | 'done'

export interface WishItem {
  id: string
  text: string
  /** Who asked, so a list gathered from several people stays attributable. */
  from: string
  /** How badly they want it, in their own words. */
  priority: 'nice' | 'useful' | 'blocking'
  status: WishStatus
  createdAt: number
}

export const PRIORITIES: { id: WishItem['priority']; label: string; hint: string }[] = [
  { id: 'nice', label: 'Nice to have', hint: 'Would be pleasant, but nothing is blocked' },
  { id: 'useful', label: 'Would help a lot', hint: 'Costs me time every week without it' },
  { id: 'blocking', label: "Can't work without it", hint: 'Stops me using the app for something' },
]

export function priorityLabel(id: WishItem['priority']): string {
  return PRIORITIES.find((item) => item.id === id)?.label ?? id
}

/** Plain text, because it has to survive being pasted into an email or a text. */
export function wishlistToText(items: WishItem[], appName = 'Personnel Expense Tracker'): string {
  const lines = [`${appName} — feature requests`, '']
  const order: WishItem['priority'][] = ['blocking', 'useful', 'nice']

  for (const priority of order) {
    const group = items.filter((item) => item.priority === priority)
    if (!group.length) continue
    lines.push(`${priorityLabel(priority).toUpperCase()}`)
    for (const item of group) {
      const date = new Date(item.createdAt).toISOString().slice(0, 10)
      lines.push(`  - ${item.text}${item.from ? `  (${item.from})` : ''}  [${date}]`)
    }
    lines.push('')
  }

  if (items.length === 0) lines.push('(nothing yet)')
  return lines.join('\n')
}
