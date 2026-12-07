// Supabase Edge Function `submit-order` (SPEC.md §6, §9).
// Принимает { customer, items: [{product_id, size, qty}], website? },
// валидирует, пересчитывает цены по таблице products, пишет заказ в orders
// и отправляет уведомление в Telegram. Клиентским ценам не доверяем.
//
// Деплой: verify_jwt = false (фронтенд ходит с publishable-ключом, это не JWT).
// Секреты (Edge Functions → Secrets): TELEGRAM_BOT_TOKEN, ORDER_NOTIFY_CHAT_ID.
// SUPABASE_URL и SUPABASE_SECRET_KEYS Supabase подставляет сам.

import { createClient } from 'npm:@supabase/supabase-js@2'

const MAX_BODY = 10_000 // байт
const MAX_ITEMS = 30
const MAX_QTY = 20
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// Те же правила, что в src/lib/utils.js — держать синхронно.
function normalizePhone(input: unknown): string | null {
  const digits = String(input ?? '').replace(/[\s\-()]/g, '')
  let m
  if ((m = digits.match(/^\+?380(\d{9})$/))) return `+380${m[1]}`
  if ((m = digits.match(/^0(\d{9})$/))) return `+380${m[1]}`
  return null
}
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

function adminKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
    if (keys.default) return keys.default
  } catch { /* fallthrough */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
}

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, adminKey(), {
  auth: { persistSession: false },
})

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const money = (n: number) => `${Math.round(n).toLocaleString('uk-UA')} грн`

async function notifyTelegram(text: string) {
  const token = Deno.env.get('TELEGRAM_BOT_TOKEN')
  const chatId = Deno.env.get('ORDER_NOTIFY_CHAT_ID')
  if (!token || !chatId) {
    console.error('Telegram secrets are not set; order saved without notification')
    return
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  })
  if (!res.ok) console.error('Telegram sendMessage failed', res.status, await res.text())
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  // ── 1. Разбор и ограничение размера ──
  const raw = await req.text()
  if (raw.length > MAX_BODY) return json({ error: 'payload_too_large' }, 413)
  let body: any
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }

  // Honeypot: боту отвечаем «успехом», но ничего не сохраняем.
  if (str(body?.website)) return json({ order_id: crypto.randomUUID() })

  // ── 2. Валидация покупателя ──
  const c = body?.customer ?? {}
  const customer = {
    customer_name: str(c.name),
    phone: normalizePhone(c.phone),
    email: str(c.email) || null,
    city: str(c.city),
    nova_poshta_branch: str(c.nova_poshta_branch),
    comment: str(c.comment) || null,
  }
  const errors: Record<string, string> = {}
  if (customer.customer_name.length < 2 || customer.customer_name.length > 60) errors.name = 'invalid'
  if (!customer.phone) errors.phone = 'invalid'
  if (customer.email && (customer.email.length > 254 || !isEmail(customer.email))) errors.email = 'invalid'
  if (!customer.city || customer.city.length > 100) errors.city = 'invalid'
  if (!customer.nova_poshta_branch || customer.nova_poshta_branch.length > 200) errors.nova_poshta_branch = 'invalid'
  if (customer.comment && customer.comment.length > 500) errors.comment = 'invalid'

  // ── 3. Валидация позиций ──
  const items = Array.isArray(body?.items) ? body.items : []
  if (items.length < 1 || items.length > MAX_ITEMS) errors.items = 'invalid'
  for (const it of items) {
    if (!UUID_RE.test(String(it?.product_id)) || typeof it?.size !== 'string'
        || !Number.isInteger(it?.qty) || it.qty < 1 || it.qty > MAX_QTY) {
      errors.items = 'invalid'
      break
    }
  }
  if (Object.keys(errors).length) return json({ error: 'validation', fields: errors }, 400)

  // ── 4. Актуальные товары и пересчёт цен на сервере ──
  const ids = [...new Set(items.map((it: any) => it.product_id))]
  const { data: products, error: pErr } = await supabase
    .from('products')
    .select('id, title, price, discount_price, sizes, is_active')
    .in('id', ids)
  if (pErr) {
    console.error('products query failed', pErr)
    return json({ error: 'server' }, 500)
  }
  const byId = new Map(products.map((p) => [p.id, p]))

  const lines = []
  const unavailable = []
  for (const it of items) {
    const p = byId.get(it.product_id)
    if (!p || !p.is_active || !p.sizes.includes(it.size)) {
      unavailable.push({ product_id: it.product_id, size: it.size })
      continue
    }
    const price = Number(p.discount_price ?? p.price)
    lines.push({ product_id: p.id, title: p.title, size: it.size, qty: it.qty, price })
  }
  if (unavailable.length) return json({ error: 'unavailable', items: unavailable }, 409)

  const total = lines.reduce((s, l) => s + l.price * l.qty, 0)

  // ── 5. Сохраняем заказ ──
  const { data: order, error: oErr } = await supabase
    .from('orders')
    .insert({ ...customer, items: lines, total })
    .select('id')
    .single()
  if (oErr) {
    console.error('order insert failed', oErr)
    return json({ error: 'server' }, 500)
  }

  // ── 6. Telegram (ошибка не ломает заказ) ──
  const num = order.id.slice(0, 6).toUpperCase()
  const text = [
    `🛍 <b>Нове замовлення #${num}</b>`,
    `👤 Ім'я: ${esc(customer.customer_name)}`,
    `📞 Телефон: ${customer.phone}`,
    customer.email ? `📧 Email: ${esc(customer.email)}` : null,
    `📍 Місто: ${esc(customer.city)} · НП: ${esc(customer.nova_poshta_branch)}`,
    '',
    ...lines.map((l) => `— ${esc(l.title)}, ${esc(l.size)} × ${l.qty} — ${money(l.price * l.qty)}`),
    '',
    `💰 <b>Разом: ${money(total)}</b>`,
    customer.comment ? `💬 Коментар: ${esc(customer.comment)}` : null,
  ].filter((x) => x !== null).join('\n')

  try {
    await notifyTelegram(text)
  } catch (e) {
    console.error('Telegram error', e)
  }

  return json({ order_id: order.id })
})
