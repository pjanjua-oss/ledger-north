import { isIOS } from '../lib/platform'
import { wishlistToText, type WishItem } from './wishlist'

/**
 * Getting a request back to whoever maintains the app.
 *
 * The point of the wish list is that someone handed this app can say what they
 * need without phoning anyone. For that to work they must not have to know an
 * address — the message has to be pre-addressed. These defaults are baked into
 * the build so a fresh install already knows where feedback goes; Settings can
 * override them per device.
 *
 * There is still no server and no analytics: nothing leaves the device until
 * the person taps send in their own mail or messages app, and they see exactly
 * what is being sent.
 */

/** Edit these to change where every copy of the app sends feedback. */
export const DEFAULT_FEEDBACK_EMAIL = ''
export const DEFAULT_FEEDBACK_SMS = ''
/** Digits only, with country code, e.g. '14165551234' - wa.me rejects +, spaces and dashes. */
export const DEFAULT_FEEDBACK_WHATSAPP = '14163651800'
export const DEFAULT_FEEDBACK_NAME = 'PJ'

/**
 * mailto: bodies are passed through the URL, and both iOS Mail and Outlook
 * start dropping them somewhere past a couple of thousand characters. Trim with
 * a visible marker rather than letting the tail vanish silently.
 */
const MAX_BODY = 1800

function trimForUrl(body: string): string {
  if (body.length <= MAX_BODY) return body
  return `${body.slice(0, MAX_BODY)}\n\n[list truncated — send the full one with Share instead]`
}

export function buildFeedbackBody(items: WishItem[], deviceNote = ''): string {
  const body = wishlistToText(items)
  return deviceNote ? `${body}\n---\n${deviceNote}` : body
}

export function mailtoLink(email: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(trimForUrl(body))}`
}

/**
 * iOS and Android disagree about the separator before `body` in an sms: URI -
 * iOS wants `&`, Android wants `?`. Getting it wrong drops the message text.
 */
/**
 * WhatsApp click-to-chat. wa.me wants the number as digits with the country
 * code and nothing else — a leading +, spaces or dashes make it fail — and it
 * opens the installed app on a phone, or WhatsApp Web on a desktop.
 */
export function whatsappLink(number: string, body: string): string {
  const digits = number.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(trimForUrl(body))}`
}

export function smsLink(number: string, body: string): string {
  const clean = number.replace(/[^\d+]/g, '')
  const separator = isIOS() ? '&' : '?'
  return `sms:${clean}${separator}body=${encodeURIComponent(trimForUrl(body))}`
}
