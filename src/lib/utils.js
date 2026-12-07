export const formatPrice = (n) => `${Math.round(n).toLocaleString('uk-UA')} грн`

export const effectivePrice = (p) => (p.discount_price != null ? p.discount_price : p.price)

// Принимает +380XXXXXXXXX, 380XXXXXXXXX, 0XXXXXXXXX (пробелы/дефисы/скобки игнорируются).
// Возвращает нормализованный +380XXXXXXXXX или null.
export function normalizePhone(input) {
  const digits = String(input).replace(/[\s\-()]/g, '')
  let m
  if ((m = digits.match(/^\+?380(\d{9})$/))) return `+380${m[1]}`
  if ((m = digits.match(/^0(\d{9})$/))) return `+380${m[1]}`
  return null
}

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
