import { useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../context/CartContext'
import { useCartLines } from '../lib/useCartLines'
import Breadcrumbs from '../components/Breadcrumbs'
import Img from '../components/Img'
import { formatPrice, isEmail, normalizePhone } from '../lib/utils'

const EMPTY = { name: '', phone: '', email: '', city: '', branch: '', comment: '', website: '' }

function validate(f) {
  const e = {}
  const name = f.name.trim()
  if (name.length < 2 || name.length > 60) e.name = "Вкажіть ім'я (2–60 символів)"
  if (!normalizePhone(f.phone)) e.phone = 'Невірний номер. Приклад: 067 123 45 67'
  if (f.email.trim() && !isEmail(f.email.trim())) e.email = 'Невірний формат email'
  if (!f.city.trim()) e.city = 'Вкажіть місто'
  if (!f.branch.trim()) e.branch = 'Вкажіть відділення або поштомат'
  if (f.comment.length > 500) e.comment = 'Максимум 500 символів'
  return e
}

const FUNCTIONS_URL = import.meta.env.VITE_SUPABASE_URL && `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`

// POST в Edge Function `submit-order` (SPEC.md §6.1). Цены сервер пересчитывает сам.
// Ключ только в заголовке apikey: publishable-ключ — не JWT, в Authorization его не кладём.
// Без VITE_SUPABASE_* — демо-режим с фейковым номером заказа.
async function submitOrder(payload) {
  if (!FUNCTIONS_URL) {
    await new Promise((r) => setTimeout(r, 900))
    return { order_id: crypto.randomUUID() }
  }
  const res = await fetch(`${FUNCTIONS_URL}/submit-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.order_id) {
    const err = new Error(data.error || `HTTP ${res.status}`)
    err.code = data.error
    throw err
  }
  return data
}

export default function Checkout() {
  const { clear } = useCart()
  const { valid, total } = useCartLines()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | error | unavailable
  const [orderId, setOrderId] = useState(null)

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length || status === 'sending') return
    if (form.website) return // honeypot
    setStatus('sending')
    try {
      const { order_id } = await submitOrder({
        customer: {
          name: form.name.trim(),
          phone: normalizePhone(form.phone),
          email: form.email.trim() || null,
          city: form.city.trim(),
          nova_poshta_branch: form.branch.trim(),
          comment: form.comment.trim() || null,
        },
        items: valid.map((l) => ({ product_id: l.product_id, size: l.size, qty: l.qty })),
        website: form.website,
      })
      setOrderId(order_id)
      clear()
    } catch (err) {
      setStatus(err.code === 'unavailable' ? 'unavailable' : 'error')
    }
  }

  if (orderId) {
    return (
      <section className="section container page-empty">
        <div className="success-icon">✓</div>
        <h1 className="section__title">Замовлення прийнято</h1>
        <p>
          Номер замовлення: <strong>#{orderId.slice(0, 6).toUpperCase()}</strong>
        </p>
        <p className="muted">Ми зв'яжемося з вами протягом 15 хвилин.</p>
        <Link to="/" className="btn">
          На головну
        </Link>
      </section>
    )
  }

  if (valid.length === 0) {
    return (
      <section className="section container page-empty">
        <h1 className="section__title">Немає товарів для замовлення</h1>
        <Link to="/#catalog" className="btn">
          До каталогу
        </Link>
      </section>
    )
  }

  const field = (k, label, props = {}) => (
    <label className={`field ${errors[k] ? 'field--error' : ''}`}>
      <span>{label}</span>
      {props.as === 'textarea' ? (
        <textarea rows={3} value={form[k]} onChange={set(k)} maxLength={500} />
      ) : (
        <input value={form[k]} onChange={set(k)} {...props} />
      )}
      {errors[k] && <small className="error">{errors[k]}</small>}
    </label>
  )

  return (
    <section className="section section--crumbs container">
      <Breadcrumbs
        items={[
          { label: 'Каталог', to: '/#catalog' },
          { label: 'Кошик', to: '/cart' },
          { label: 'Оформлення замовлення' },
        ]}
      />
      <h1 className="section__title">Оформлення замовлення</h1>
      <p className="notice">Ми зв'яжемося з вами протягом 15 хвилин для підтвердження замовлення.</p>
      <div className="cart-layout">
        <form className="form" onSubmit={onSubmit} noValidate>
          {field('name', "Ім'я *", { autoComplete: 'name' })}
          {field('phone', 'Телефон *', { type: 'tel', autoComplete: 'tel', placeholder: '+380 __ ___ __ __' })}
          {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
          <div className="form__row">
            {field('city', 'Місто *', { autoComplete: 'address-level2' })}
            {field('branch', 'Відділення Нової Пошти *', { placeholder: '№ або адреса поштомату' })}
          </div>
          {field('comment', 'Коментар', { as: 'textarea' })}
          <input
            className="hp"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={set('website')}
            aria-hidden="true"
          />
          {status === 'error' && (
            <p className="error">Не вдалося надіслати замовлення. Перевірте з'єднання та спробуйте ще раз.</p>
          )}
          {status === 'unavailable' && (
            <p className="error">
              Деякі товари вже недоступні. <Link to="/cart">Перевірте кошик</Link> і спробуйте ще раз.
            </p>
          )}
          <button className="btn btn--block" disabled={status === 'sending'}>
            {status === 'sending' ? 'Надсилаємо…' : 'Оформити замовлення'}
          </button>
        </form>

        <aside className="summary">
          <h2 className="summary__title">Ваше замовлення</h2>
          <ul className="summary__list">
            {valid.map((l) => (
              <li key={`${l.product_id}-${l.size}`}>
                <Img src={l.product.main_image_url} alt="" className="summary__img" />
                <div className="summary__info">
                  <span className="summary__name">{l.product.title}</span>
                  <span className="muted small">
                    Розмір: {l.size}, {l.qty} шт.
                  </span>
                </div>
                <span className="summary__sum">{formatPrice(l.sum)}</span>
              </li>
            ))}
          </ul>
          <div className="summary__row">
            <span>Разом</span>
            <strong>{formatPrice(total)}</strong>
          </div>
        </aside>
      </div>
    </section>
  )
}
