import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { CATEGORIES, STORE } from '../config'
import { useProducts } from '../context/ProductsContext'
import Img from '../components/Img'
import ProductCard from '../components/ProductCard'
import ProductModal from '../components/ProductModal'

const scrollToId = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

export default function Home() {
  const { products, loading, error } = useProducts()
  const [params, setParams] = useSearchParams()
  const { hash } = useLocation()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (hash) setTimeout(() => scrollToId(hash.slice(1)), 50)
  }, [hash])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) => (category === 'all' || p.category === category) && (!q || p.title.toLowerCase().includes(q)),
    )
  }, [products, category, query])

  const openId = params.get('product')
  const openProduct = products.find((p) => p.id === openId)

  const openModal = (id) => setParams({ product: id }, { preventScrollReset: true })
  const closeModal = () => setParams({}, { preventScrollReset: true })

  const pickCategory = (id) => {
    setCategory(id)
    scrollToId('catalog')
  }

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <Img src={STORE.heroImage} alt="Shaty.Store — нова колекція" className="hero__img" loading="eager" />
        <div className="hero__overlay" />
        <div className="container hero__content">
          <p className="hero__eyebrow">Нова колекція · Осінь–Зима</p>
          <h1 className="hero__title">
            Одяг, у якому
            <br />
            ти — <em>головний</em>
          </h1>
          <p className="hero__text">{STORE.slogan}. Оформлення за хвилину, без реєстрації.</p>
          <button className="btn btn--light" onClick={() => scrollToId('catalog')}>
            До каталогу
          </button>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="section container" id="categories">
        <div className="section__head">
          <h2 className="section__title">Категорії</h2>
        </div>
        <div className="cats">
          {CATEGORIES.map((c) => (
            <button key={c.id} className="cat" onClick={() => pickCategory(c.id)}>
              <Img src={c.image} alt={c.label} className="cat__img" />
              <span className="cat__label">{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* CATALOG */}
      <section className="section container" id="catalog">
        <div className="section__head">
          <h2 className="section__title">Каталог</h2>
          <label className="search">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Пошук за назвою"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>

        <div className="chips" role="tablist">
          {[{ id: 'all', label: 'Усі' }, ...CATEGORIES].map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={category === c.id}
              className={`chip ${category === c.id ? 'chip--active' : ''}`}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading && <p className="muted center">Завантаження…</p>}
        {error && <p className="error center">Не вдалося завантажити товари. Спробуйте оновити сторінку.</p>}
        {!loading && !error && filtered.length === 0 && <p className="empty">Нічого не знайдено</p>}

        <div className="grid">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onOpen={() => openModal(p.id)} />
          ))}
        </div>
      </section>

      {/* DELIVERY */}
      <section className="section container" id="delivery">
        <div className="delivery">
          <div>
            <h2 className="section__title">Доставка та оплата</h2>
            <ul className="delivery__list">
              {STORE.delivery.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="delivery__card">
            <h3>Зв'язатися з нами</h3>
            <a className="delivery__phone" href={STORE.phoneHref}>
              {STORE.phone}
            </a>
            <a className="link" href={STORE.instagram} target="_blank" rel="noreferrer">
              Instagram {STORE.instagramHandle} ↗
            </a>
            <div className="delivery__store">
              <span className="muted">Офлайн-магазин</span>
              <strong>
                {STORE.city}, {STORE.address}
              </strong>
              <span className="muted">{STORE.hours}</span>
            </div>
          </div>
        </div>
      </section>

      {openProduct && <ProductModal key={openProduct.id} product={openProduct} onClose={closeModal} />}
    </>
  )
}
