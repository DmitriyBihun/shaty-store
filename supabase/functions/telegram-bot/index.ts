// Supabase Edge Function `telegram-bot` — бот для добавления товаров (SPEC.md §5).
// Отдельный бот от уведомлений о заказах: свой токен, работает через webhook.
//
// Деплой: verify_jwt = false (Telegram не шлёт JWT; проверяем secret_token).
// Секреты: ADMIN_BOT_TOKEN, ADMIN_CHAT_IDS (через запятую), TELEGRAM_WEBHOOK_SECRET,
//          SITE_URL (необязательно — ссылка на товар после публикации).
// Webhook ставится с max_connections=1: апдейты приходят строго по очереди,
// иначе фото из альбома гонялись бы за одну и ту же строку bot_sessions.

import { createClient } from 'npm:@supabase/supabase-js@2'

const TOKEN = Deno.env.get('ADMIN_BOT_TOKEN') ?? ''
const WEBHOOK_SECRET = Deno.env.get('TELEGRAM_WEBHOOK_SECRET') ?? ''
const ADMINS = new Set((Deno.env.get('ADMIN_CHAT_IDS') ?? '').split(',').map((s) => s.trim()).filter(Boolean))
const SITE_URL = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '')
const BUCKET = 'product-images'
const MAX_PHOTOS = 6

function adminKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
    if (keys.default) return keys.default
  } catch { /* fallthrough */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, adminKey(), { auth: { persistSession: false } })

// ─── Справочники (значения category/sizes должны совпадать с БД) ────────────
const CATEGORIES: [string, string][] = [
  ['pants', 'Штани'], ['shorts', 'Шорти'], ['jackets', 'Куртки'],
  ['tshirts', 'Футболки'], ['hats', 'Шапки'], ['longsleeves', 'Лонгсліви'],
]
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size']
const DONE_TEXT = '✅ Готово'

// Порядок шагов FSM. В режиме исправления после шага возвращаемся к превью.
const FLOW = ['photos', 'main', 'title', 'description', 'price', 'discount', 'category', 'sizes', 'preview']

type Photo = { path: string; url: string }
type Draft = {
  photos: Photo[]
  main: number
  title?: string
  description?: string
  price?: number
  discount_price?: number | null
  category?: string
  sizes: string[]
  editing?: boolean
}
type Session = { chat_id: number; step: string; draft: Draft }

// ─── Telegram API ───────────────────────────────────────────────────────────
async function tg(method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!data.ok) console.error(`Telegram ${method} failed`, data)
  return data
}
const send = (chat_id: number, text: string, reply_markup?: unknown) =>
  tg('sendMessage', { chat_id, text, parse_mode: 'HTML', reply_markup })
const kb = (rows: string[][][]) => ({
  inline_keyboard: rows.map((r) => r.map(([text, callback_data]) => ({ text, callback_data }))),
})
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const money = (n: number) => `${n.toLocaleString('uk-UA')} грн`

// ─── Сессии ─────────────────────────────────────────────────────────────────
const emptyDraft = (): Draft => ({ photos: [], main: 0, sizes: [] })

async function loadSession(chat_id: number): Promise<Session | null> {
  const { data, error } = await db.from('bot_sessions').select('chat_id, step, draft').eq('chat_id', chat_id).maybeSingle()
  if (error) throw error
  return data as Session | null
}
async function saveSession(s: Session) {
  const { error } = await db.from('bot_sessions')
    .upsert({ chat_id: s.chat_id, step: s.step, draft: s.draft, updated_at: new Date().toISOString() })
  if (error) throw error
}
async function dropSession(chat_id: number) {
  await db.from('bot_sessions').delete().eq('chat_id', chat_id)
}
async function removePhotos(photos: Photo[]) {
  if (!photos.length) return
  const { error } = await db.storage.from(BUCKET).remove(photos.map((p) => p.path))
  if (error) console.error('storage remove failed', error)
}

// ─── Вопросы на каждом шаге ─────────────────────────────────────────────────
async function ask(s: Session) {
  const c = s.chat_id
  const d = s.draft
  switch (s.step) {
    case 'photos':
      return send(c, `📷 Надішли до ${MAX_PHOTOS} фото товару (можна альбомом), потім натисни «${DONE_TEXT}».`, {
        keyboard: [[{ text: DONE_TEXT }]], resize_keyboard: true,
      })
    case 'main': {
      await tg('sendMediaGroup', {
        chat_id: c,
        media: d.photos.map((p, i) => ({ type: 'photo', media: p.url, caption: String(i + 1) })),
      })
      const nums = d.photos.map((_, i): [string, string] => [String(i + 1), `main:${i}`])
      return send(c, '⭐ Обери головне фото:', kb([nums]))
    }
    case 'title':
      return send(c, '✏️ Введи назву товару (2–100 символів):')
    case 'description':
      return send(c, '📝 Введи опис (до 1000 символів):')
    case 'price':
      return send(c, '💰 Введи ціну в гривнях (лише число, напр. 1200):')
    case 'discount':
      return send(c, `🏷 Введи ціну зі знижкою (менше ніж ${money(d.price!)}) або пропусти:`,
        kb([[['Пропустити', 'discount:skip']]]))
    case 'category': {
      const btns = CATEGORIES.map(([id, name]): [string, string] => [name, `cat:${id}`])
      return send(c, '🗂 Обери категорію:', kb([btns.slice(0, 2), btns.slice(2, 4), btns.slice(4, 6)]))
    }
    case 'sizes':
      return send(c, '📏 Вкажи розміри (можна кілька), потім «Готово»:', sizesKb(d.sizes))
    case 'preview':
      return preview(s)
  }
}

function sizesKb(selected: string[]) {
  const b = SIZES.map((sz): [string, string] => [`${selected.includes(sz) ? '✅ ' : ''}${sz}`, `size:${sz}`])
  return kb([b.slice(0, 3), b.slice(3, 6), [b[6]], [['Готово', 'sizes:done']]])
}

function card(d: Draft) {
  const cat = CATEGORIES.find(([id]) => id === d.category)?.[1] ?? '—'
  const price = d.discount_price != null
    ? `<s>${money(d.price!)}</s> → <b>${money(d.discount_price)}</b>`
    : `<b>${money(d.price!)}</b>`
  return [
    `<b>${esc(d.title ?? '')}</b>`,
    d.description ? esc(d.description) : null,
    '',
    `💰 ${price}`,
    `🗂 ${cat}`,
    `📏 ${d.sizes.join(', ')}`,
    `📷 Фото: ${d.photos.length}`,
  ].filter((x) => x !== null).join('\n')
}

async function preview(s: Session) {
  const d = s.draft
  const text = `👀 Превʼю:\n\n${card(d)}`
  const buttons = kb([[['✅ Опублікувати', 'publish'], ['✏️ Виправити', 'edit']]])
  // Подпись к фото ограничена 1024 символами — длинный опис шлём отдельным сообщением.
  if (text.length <= 1000) {
    return tg('sendPhoto', {
      chat_id: s.chat_id, photo: d.photos[d.main].url, caption: text, parse_mode: 'HTML', reply_markup: buttons,
    })
  }
  await tg('sendPhoto', { chat_id: s.chat_id, photo: d.photos[d.main].url })
  return send(s.chat_id, text, buttons)
}

// Переход к следующему шагу (или обратно к превью в режиме исправления).
async function advance(s: Session) {
  if (s.draft.editing && s.step !== 'photos') {
    s.step = 'preview'
  } else {
    s.step = FLOW[FLOW.indexOf(s.step) + 1]
  }
  // Одно фото — выбирать головное не нужно.
  if (s.step === 'main' && s.draft.photos.length === 1) {
    s.draft.main = 0
    return advance(s)
  }
  await saveSession(s)
  await ask(s)
}

// ─── Шаг «фото» ─────────────────────────────────────────────────────────────
async function addPhoto(s: Session, msg: any) {
  if (s.draft.photos.length >= MAX_PHOTOS) {
    return send(s.chat_id, `⚠️ Максимум ${MAX_PHOTOS} фото — це фото пропущено. Натисни «${DONE_TEXT}».`)
  }
  // Самый большой вариант, который отдаёт Telegram (обычно до 1280 px).
  const ph = msg.photo[msg.photo.length - 1]
  const file = await tg('getFile', { file_id: ph.file_id })
  if (!file.ok) throw new Error('getFile failed')
  const res = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${file.result.file_path}`)
  if (!res.ok) throw new Error(`download failed ${res.status}`)
  const bytes = new Uint8Array(await res.arrayBuffer())
  const path = `products/${crypto.randomUUID()}.jpg`
  const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' })
  if (error) throw error
  const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
  s.draft.photos.push({ path, url })
  await saveSession(s)
  return send(s.chat_id, `📷 Фото ${s.draft.photos.length}/${MAX_PHOTOS} додано.`)
}

// ─── Ввод текста по шагам ───────────────────────────────────────────────────
function parseMoney(t: string): number | null {
  const n = Number(t.replace(/\s/g, '').replace(',', '.').replace(/грн\.?$/i, ''))
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null
}

async function onText(s: Session, text: string) {
  const c = s.chat_id
  const d = s.draft
  switch (s.step) {
    case 'photos':
      if (text !== DONE_TEXT) return send(c, `Надішли фото або натисни «${DONE_TEXT}».`)
      if (!d.photos.length) return send(c, '⚠️ Потрібне хоча б одне фото.')
      await send(c, `Фото збережено: ${d.photos.length}.`, { remove_keyboard: true })
      if (d.main >= d.photos.length) d.main = 0
      return advance(s)
    case 'title':
      if (text.length < 2 || text.length > 100) return send(c, '⚠️ Назва має бути від 2 до 100 символів. Спробуй ще раз:')
      d.title = text
      return advance(s)
    case 'description':
      if (text.length > 1000) return send(c, `⚠️ Опис задовгий (${text.length}/1000). Скороти, будь ласка:`)
      d.description = text
      return advance(s)
    case 'price': {
      const n = parseMoney(text)
      if (n == null) return send(c, '⚠️ Потрібне додатне число, напр. 1200. Спробуй ще раз:')
      d.price = n
      if (d.discount_price != null && d.discount_price >= n) {
        d.discount_price = null
        await send(c, 'ℹ️ Знижку скинуто: вона була не меншою за нову ціну.')
      }
      return advance(s)
    }
    case 'discount': {
      const n = parseMoney(text)
      if (n == null || n >= d.price!) {
        return send(c, `⚠️ Ціна зі знижкою має бути числом менше ${money(d.price!)}. Або натисни «Пропустити».`,
          kb([[['Пропустити', 'discount:skip']]]))
      }
      d.discount_price = n
      return advance(s)
    }
    default:
      // На шагах с кнопками напоминаем вопрос.
      await send(c, '👆 Скористайся кнопками.')
      return ask(s)
  }
}

// ─── Нажатия inline-кнопок ──────────────────────────────────────────────────
async function onCallback(s: Session | null, chat_id: number, cq: any) {
  const data: string = cq.data ?? ''
  const answer = (text?: string, show_alert = false) =>
    tg('answerCallbackQuery', { callback_query_id: cq.id, text, show_alert })

  // Кнопки для выбора «продолжить черновик / начать заново».
  if (data === 'draft:continue') {
    await answer()
    if (!s) return send(chat_id, 'Чернетки немає. Почни з /add')
    return ask(s)
  }
  if (data === 'draft:new') {
    await answer()
    if (s) await removePhotos(s.draft.photos)
    return startDraft(chat_id)
  }

  if (!s) return answer('Чернетку не знайдено. Почни з /add', true)
  const d = s.draft
  const [kind, value] = data.split(':')
  const stale = () => answer('Ця кнопка вже неактуальна.')

  switch (kind) {
    case 'main': {
      if (s.step !== 'main') return stale()
      const i = Number(value)
      if (!(i >= 0 && i < d.photos.length)) return stale()
      d.main = i
      await answer(`Головне фото: ${i + 1}`)
      return advance(s)
    }
    case 'discount':
      if (s.step !== 'discount') return stale()
      d.discount_price = null
      await answer('Без знижки')
      return advance(s)
    case 'cat': {
      if (s.step !== 'category' || !CATEGORIES.some(([id]) => id === value)) return stale()
      d.category = value
      await answer(CATEGORIES.find(([id]) => id === value)![1])
      return advance(s)
    }
    case 'size': {
      if (s.step !== 'sizes' || !SIZES.includes(value)) return stale()
      d.sizes = d.sizes.includes(value) ? d.sizes.filter((x) => x !== value) : [...d.sizes, value]
      d.sizes.sort((a, b) => SIZES.indexOf(a) - SIZES.indexOf(b))
      await saveSession(s)
      await answer()
      return tg('editMessageReplyMarkup', {
        chat_id, message_id: cq.message.message_id, reply_markup: sizesKb(d.sizes),
      })
    }
    case 'sizes':
      if (s.step !== 'sizes') return stale()
      if (!d.sizes.length) return answer('Обери хоча б один розмір.', true)
      await answer()
      return advance(s)
    case 'publish':
      if (s.step !== 'preview') return stale()
      await answer()
      return publish(s)
    case 'edit':
      if (s.step !== 'preview') return stale()
      await answer()
      return send(chat_id, 'Що виправити?', kb([
        [['Фото', 'fix:photos'], ['Головне фото', 'fix:main']],
        [['Назву', 'fix:title'], ['Опис', 'fix:description']],
        [['Ціну', 'fix:price'], ['Знижку', 'fix:discount']],
        [['Категорію', 'fix:category'], ['Розміри', 'fix:sizes']],
        [['← Назад до превʼю', 'fix:back']],
      ]))
    case 'fix': {
      if (s.step !== 'preview') return stale()
      await answer()
      if (value === 'back') return preview(s)
      if (!FLOW.includes(value)) return stale()
      if (value === 'main' && d.photos.length === 1) return send(chat_id, 'Фото лише одне — воно й головне.')
      d.editing = true
      if (value === 'photos') {
        // Новые фото заменяют старые целиком.
        await removePhotos(d.photos)
        d.photos = []
        d.main = 0
      }
      s.step = value
      await saveSession(s)
      return ask(s)
    }
    default:
      return stale()
  }
}

// ─── Публикация ─────────────────────────────────────────────────────────────
async function publish(s: Session) {
  const d = s.draft
  const ordered = [d.photos[d.main], ...d.photos.filter((_, i) => i !== d.main)]
  const { data, error } = await db.from('products').insert({
    title: d.title,
    description: d.description || null,
    price: d.price,
    discount_price: d.discount_price ?? null,
    sizes: d.sizes,
    category: d.category,
    main_image_url: ordered[0].url,
    gallery_urls: ordered.map((p) => p.url),
    is_active: true,
  }).select('id').single()
  if (error) {
    console.error('product insert failed', error)
    return send(s.chat_id, `❌ Не вдалося опублікувати: ${esc(error.message)}\nСпробуй «✏️ Виправити» або /cancel.`)
  }
  await dropSession(s.chat_id)
  const link = SITE_URL ? `\n\n🔗 ${SITE_URL}/?product=${data.id}` : ''
  return send(s.chat_id, `✅ Товар опубліковано на сайті!${link}\n\nДодати ще — /add`)
}

// ─── Команды ────────────────────────────────────────────────────────────────
async function startDraft(chat_id: number) {
  const s: Session = { chat_id, step: 'photos', draft: emptyDraft() }
  await saveSession(s)
  return ask(s)
}

const HELP = [
  '👋 Бот для додавання товарів на сайт Shaty.Store.',
  '',
  '/add — додати товар',
  '/cancel — скасувати поточне додавання',
  '',
  'Сховати або видалити товар — у Supabase Studio, таблиця products.',
].join('\n')

async function onCommand(s: Session | null, chat_id: number, cmd: string) {
  switch (cmd) {
    case '/start':
    case '/help':
      return send(chat_id, HELP, { remove_keyboard: true })
    case '/add':
      if (s) {
        return send(chat_id, 'У тебе є незавершена чернетка. Що робимо?', kb([
          [['▶️ Продовжити', 'draft:continue'], ['🆕 Почати заново', 'draft:new']],
        ]))
      }
      return startDraft(chat_id)
    case '/cancel':
      if (!s) return send(chat_id, 'Немає чого скасовувати. Почати — /add', { remove_keyboard: true })
      await removePhotos(s.draft.photos)
      await dropSession(chat_id)
      return send(chat_id, '🗑 Додавання скасовано, фото чернетки видалено.', { remove_keyboard: true })
    default:
      return send(chat_id, 'Невідома команда. /help — список команд.')
  }
}

// ─── Входная точка webhook ──────────────────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok')
  // Telegram подписывает запросы заданным при setWebhook secret_token.
  if (!WEBHOOK_SECRET || req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== WEBHOOK_SECRET) {
    return new Response('forbidden', { status: 401 })
  }

  let update: any
  try {
    update = await req.json()
  } catch {
    return new Response('ok')
  }

  const msg = update.message
  const cq = update.callback_query
  const chat_id: number | undefined = msg?.chat?.id ?? cq?.message?.chat?.id
  const from_id: number | undefined = msg?.from?.id ?? cq?.from?.id
  if (!chat_id || !from_id) return new Response('ok')

  try {
    // Только личные чаты админов из белого списка.
    if (!ADMINS.has(String(from_id)) || (msg && msg.chat.type !== 'private')) {
      if (cq) await tg('answerCallbackQuery', { callback_query_id: cq.id, text: 'Доступ закрито.' })
      else await send(chat_id, '⛔ Доступ закрито.')
      return new Response('ok')
    }

    const s = await loadSession(chat_id)

    if (cq) {
      await onCallback(s, chat_id, cq)
    } else if (msg.text?.startsWith('/')) {
      await onCommand(s, chat_id, msg.text.split(/[\s@]/)[0].toLowerCase())
    } else if (!s) {
      await send(chat_id, 'Щоб додати товар — /add')
    } else if (msg.photo) {
      if (s.step === 'photos') await addPhoto(s, msg)
      else await send(chat_id, 'Зараз фото не потрібне. Щоб замінити фото — «✏️ Виправити» у превʼю.')
    } else if (typeof msg.text === 'string') {
      await onText(s, msg.text.trim())
    } else {
      await send(chat_id, 'Не розумію цей тип повідомлення.')
      await ask(s)
    }
  } catch (e) {
    console.error('handler error', e)
    await send(chat_id, '❌ Сталася помилка. Спробуй ще раз або /cancel.')
  }
  // Всегда 200, иначе Telegram будет повторять апдейт.
  return new Response('ok')
})
