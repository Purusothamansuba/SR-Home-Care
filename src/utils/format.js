/**
 * Formats an INR currency amount cleanly. Returns '—' when price is not set.
 */
export function formatCurrency(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—'
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2,
  }).format(Number(amount))
}

/**
 * Returns verified Tamil text if language is 'ta' and text exists,
 * otherwise falls back to the approved English text.
 */
export function getLocalizedText(language, enText, taText) {
  if (language === 'ta' && typeof taText === 'string' && taText.trim().length > 0) {
    return taText
  }
  return enText || ''
}

export function formatDate(dateString) {
  if (!dateString) return '—'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateString))
  } catch {
    return dateString
  }
}

export function formatDateTime(dateString) {
  if (!dateString) return '—'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateString))
  } catch {
    return dateString
  }
}
