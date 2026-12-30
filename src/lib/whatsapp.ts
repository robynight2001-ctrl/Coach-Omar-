export const OFFICIAL_WHATSAPP_COUNTRY = 'Egypt';
export const OFFICIAL_WHATSAPP_FLAG = '🇪🇬';
export const OFFICIAL_WHATSAPP_DIAL_CODE = '+20';
export const OFFICIAL_WHATSAPP_LOCAL = '01027629072';
export const OFFICIAL_WHATSAPP_INTERNATIONAL = '+201027629072';
export const OFFICIAL_WHATSAPP_DISPLAY = '+20 102 762 9072';
export const OFFICIAL_WHATSAPP_DIGITS = '201027629072';
export const OFFICIAL_WHATSAPP_URL = `https://wa.me/${OFFICIAL_WHATSAPP_DIGITS}`;

const LEGACY_PLACEHOLDER_DIGITS = new Set([
  '201000000000',
  '1234567890',
  '01000000000',
  '201001234567',
]);

/**
 * Normalizes any Egyptian local/international phone string or wa.me link
 * into a clean international digits string suitable for https://wa.me/<digits>.
 * Falls back to Coach Omar Elattar's official Egyptian WhatsApp number.
 */
export function normalizeWhatsAppDigits(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') {
    return OFFICIAL_WHATSAPP_DIGITS;
  }

  const trimmed = raw.trim();
  const waMatch = trimmed.match(/wa\.me\/([0-9+]+)/i);
  const candidate = waMatch ? waMatch[1] : trimmed;
  let digits = candidate.replace(/[^0-9]/g, '');

  if (!digits || LEGACY_PLACEHOLDER_DIGITS.has(digits)) {
    return OFFICIAL_WHATSAPP_DIGITS;
  }

  // Handle Egyptian local format starting with 01...
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `20${digits.slice(1)}`;
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  if (LEGACY_PLACEHOLDER_DIGITS.has(digits)) {
    return OFFICIAL_WHATSAPP_DIGITS;
  }

  return digits;
}

export function normalizeWhatsAppInternational(raw?: string | null): string {
  return `+${normalizeWhatsAppDigits(raw)}`;
}

export function buildWhatsAppUrl(phone?: string | null, message?: string): string {
  const digits = normalizeWhatsAppDigits(phone);
  if (!message) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function replaceLegacyBrandText(text: string): string {
  return text
    .replace(/COACH\s+MATBOLY/g, 'COACH OMAR ELATTAR')
    .replace(/Coach\s+Matboly/g, 'Coach Omar Elattar')
    .replace(/coachmatboly\.com/gi, 'coachomarelattar.com')
    .replace(/Matboly/g, 'Omar Elattar')
    .replace(/MATBOLY/g, 'OMAR ELATTAR')
    .replace(/كوتش\s+المتبولي/g, 'كوتش عمر العطار')
    .replace(/المتبولي/g, 'عمر العطار')
    .replace(/كوتش\s+مدبولي/g, 'كوتش عمر العطار')
    .replace(/مدبولي/g, 'عمر العطار')
    .replace(/\+20\s*100\s*000\s*0000/g, OFFICIAL_WHATSAPP_DISPLAY)
    .replace(/\+201000000000/g, OFFICIAL_WHATSAPP_INTERNATIONAL)
    .replace(/wa\.me\/201000000000/g, `wa.me/${OFFICIAL_WHATSAPP_DIGITS}`)
    .replace(/01000000000/g, OFFICIAL_WHATSAPP_LOCAL);
}
