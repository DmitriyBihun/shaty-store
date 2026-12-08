import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { CATEGORIES, STORE } from '../config'
import { useProducts } from '../context/ProductsContext'
import Img from '../components/Img'
import logoUrl from '../assets/logo.svg'
import ProductCard from '../components/ProductCard'

// Сколько карточек показываем сразу и добавляем по кнопке «Показати ще»
const PAGE_SIZE = 20

const scrollToId = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

export default function Home() {
  const { products, trending, loading, error } = useProducts()
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)

  useEffect(() => {
    if (hash) setTimeout(() => scrollToId(hash.slice(1)), 50)
  }, [hash])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) => (category === 'all' || p.category === category) && (!q || p.title.toLowerCase().includes(q)),
    )
  }, [products, category, query])

  // Старые ссылки вида /?product=<id> (из попапа) ведут на страницу товара.
  const legacyId = params.get('product')
  if (legacyId) return <Navigate to={`/product/${encodeURIComponent(legacyId)}`} replace />

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <Img src={STORE.heroImage} alt="Shaty.Store — нова колекція" className="hero__img" loading="eager" />
        <div className="hero__overlay" />
        <div className="container hero__content">
          <h1 className="hero__title" lang="en">
            <span>The Art</span>
            <span>of Style</span>
          </h1>
          <p className="hero__text">{STORE.slogan}. Оформлення за хвилину, без реєстрації.</p>
          <button className="btn btn--light hero__cta" onClick={() => scrollToId('catalog')}>
            До каталогу
          </button>
        </div>
      </section>

      {/* ABOUT */}
      <section className="about container" aria-label="Про магазин">
        <img src={logoUrl} alt="Shaty.Store" className="about__logo" width="135" height="36" />
        <div className="about__text">
          <p>
            Shaty.Store народився з любові до одягу та віри в те, що стиль великих брендів має бути доступним кожному.
            Ми відбираємо речі, які самі хочемо носити: якісні тканини, сучасні силуети й деталі, що роблять образ
            завершеним.
          </p>
          <p>
            Для нас одяг — це про самовираження, впевненість щодня і гарні моменти — на вулиці, на роботі й поза нею.
            Наш магазин — у Житомирі, а замовлення ми відправляємо по всій Україні.
          </p>
        </div>
      </section>

      {/* TRENDING NOW — последние товары из каталога; пока каталог пуст, блок скрыт */}
      {trending.length > 0 && (
        <section className="trend" aria-labelledby="trend-title">
          <div className="container">
            <h2 className="section__title" id="trend-title">
              Trending Now
            </h2>
          </div>
          <ul className="trend__list">
            {trending.map((p) => (
              <li key={p.id} className="trend__item">
                <Img src={p.main_image_url} alt={p.title} className="trend__img" />
                <div className="trend__body">
                  <h3 className="trend__title">{p.title}</h3>
                  <Link className="trend__btn" to={`/product/${p.id}`}>
                    Купити
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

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
              onChange={(e) => {
                setQuery(e.target.value)
                setVisible(PAGE_SIZE)
              }}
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
              onClick={() => {
                setCategory(c.id)
                setVisible(PAGE_SIZE)
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading && <p className="muted center">Завантаження…</p>}
        {error && <p className="error center">Не вдалося завантажити товари. Спробуйте оновити сторінку.</p>}
        {!loading && !error && filtered.length === 0 && <p className="empty">Нічого не знайдено</p>}

        <div className="grid">
          {filtered.slice(0, visible).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>

        {filtered.length > visible && (
          <div className="more">
            <span className="muted small">
              Показано {visible} з {filtered.length}
            </span>
            <button className="btn btn--outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Показати ще
            </button>
          </div>
        )}
      </section>

      {/* DELIVERY */}
      <section className="section container" id="delivery">
        <h2 className="section__title">Доставка та оплата</h2>

        <ol className="delivery">
          {STORE.delivery.map((d, i) => (
            <li key={d.title} className="delivery__item">
              <span className="delivery__num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="delivery__title">{d.title}</h3>
              <p className="delivery__text">{d.text}</p>
            </li>
          ))}
        </ol>

        <div className="contacts">
          <div className="contacts__cell">
            <span className="contacts__label">Телефон</span>
            <a className="contacts__value" href={STORE.phoneHref}>
              {STORE.phone}
            </a>
          </div>
          <div className="contacts__cell">
            <span className="contacts__label">Instagram</span>
            <a className="contacts__value" href={STORE.instagram} target="_blank" rel="noreferrer">
              {STORE.instagramHandle} ↗
            </a>
          </div>
          <div className="contacts__cell">
            <span className="contacts__label">Офлайн-магазин</span>
            <span className="contacts__value">
              {STORE.city}, {STORE.address}
            </span>
            <span className="muted small">{STORE.hours}</span>
          </div>
        </div>
      </section>
    </>
  )
}
