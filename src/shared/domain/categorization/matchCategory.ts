import type { CategoryRule } from '../types';

/**
 * Suggests a category rule for a transaction description by case-insensitive substring match.
 * When multiple rules match, prefers higher `priority`, then the longer (more specific) pattern.
 * Never guesses when nothing matches — callers should fall back to an "Other"/uncategorized state.
 */
export function suggestCategory(description: string, rules: CategoryRule[]): CategoryRule | null {
  const desc = description.toUpperCase();
  const matches = rules.filter((r) => r.isActive && r.pattern.trim().length > 0 && desc.includes(r.pattern.toUpperCase()));
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.priority - a.priority || b.pattern.length - a.pattern.length);
  return matches[0];
}
